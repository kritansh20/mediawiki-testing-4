import BlankPage from 'wdio-mediawiki/BlankPage.js';
import LoginPage from 'wdio-mediawiki/LoginPage.js';
import { createApiClient } from 'wdio-mediawiki/Api.js';
import { getTestString, isTargetNotWikitext } from 'wdio-mediawiki/Util.js';
import EditFormPage from '../pageobjects/editform.page.js';
import ArticleViewPage from '../pageobjects/articleview.page.js';
import EditHistoryPage from '../pageobjects/edithistory.page.js';

async function readPage( apiClient, title ) {
	const response = await apiClient.request( {
		action: 'query',
		prop: 'revisions',
		rvprop: 'content|user',
		rvslots: 'main',
		titles: title,
		formatversion: 2
	} );
	const page = response.query.pages[ 0 ];
	if ( page.missing ) {
		return null;
	}
	const revision = page.revisions[ 0 ];
	return { text: revision.slots.main.content, user: revision.user };
}

async function waitForServerTimeAfter( apiClient, timestamp ) {
	await browser.waitUntil( async () => {
		const response = await apiClient.request( { action: 'query', curtimestamp: 1 } );
		return response.curtimestamp > timestamp;
	}, { timeoutMsg: `server time did not pass ${ timestamp }` } );
}

describe( 'Page editing', () => {
	let apiClient, otherApiClient, name, content;

	before( async () => {
		apiClient = await createApiClient();
		const otherUser = getTestString( 'EditingOther-' );
		const otherPassword = getTestString();
		await apiClient.createAccount( otherUser, otherPassword );
		otherApiClient = await createApiClient( { username: otherUser, password: otherPassword } );
	} );

	describe( 'as a registered user', () => {
		before( async () => {
			await LoginPage.loginAdmin();
		} );

		beforeEach( async function () {
			name = getTestString( 'PageEditing-' );
			content = getTestString( 'content-' );
			await BlankPage.open();
			if ( await isTargetNotWikitext( name ) ) {
				this.skip();
			}
		} );

		it( 'should show the edit summary in the page history', async () => {
			const summary = getTestString( 'summary-' );
			await apiClient.edit( name, content, 'initial version' );

			await EditFormPage.edit( name, getTestString( 'changed-' ), { summary } );
			await expect( ArticleViewPage.heading ).toHaveText( name );

			await EditHistoryPage.open( name );
			await expect( EditHistoryPage.revisions ).toBeElementsArrayOfSize( 2 );
			const [ latest, initial ] = await EditHistoryPage.revisions;
			await expect( EditHistoryPage.comment( latest ) ).toHaveText( summary );
			await expect( EditHistoryPage.comment( initial ) ).toHaveText( 'initial version' );
		} );

		it( 'should flag a minor edit with "m" in the page history', async () => {
			await apiClient.edit( name, content, 'initial version' );

			await EditFormPage.edit( name, getTestString( 'minor-' ), { minor: true } );
			await expect( ArticleViewPage.heading ).toHaveText( name );

			await EditHistoryPage.open( name );
			await expect( EditHistoryPage.revisions ).toBeElementsArrayOfSize( 2 );
			const [ latest, initial ] = await EditHistoryPage.revisions;
			await expect( EditHistoryPage.minorFlag( latest ) ).toHaveText( 'm' );
			await expect( EditHistoryPage.minorFlag( initial ) ).not.toExist();
		} );

		it( 'should edit only the chosen section and keep the other sections', async () => {
			await apiClient.edit( name, '== One ==\nfirst body\n\n== Two ==\nsecond body\n\n== Three ==\nthird body' );

			await EditFormPage.openSection( name, 2 );
			await expect( EditFormPage.heading ).toHaveText( `Editing ${ name } (section)` );
			await expect( EditFormPage.textbox ).toHaveValue( '== Two ==\nsecond body' );

			await EditFormPage.textbox.setValue( '== Two ==\nreplaced body' );
			await EditFormPage.save();
			await expect( ArticleViewPage.heading ).toHaveText( name );

			const page = await readPage( apiClient, name );
			expect( page.text ).toBe( '== One ==\nfirst body\n\n== Two ==\nreplaced body\n\n== Three ==\nthird body' );
		} );

		it( 'should show the edit conflict screen when the page changed after the form was opened', async () => {
			const mine = getTestString( 'mine-' );
			const theirs = getTestString( 'theirs-' );
			const created = await apiClient.edit( name, content, 'initial version' );

			await EditFormPage.open( name );
			await EditFormPage.textbox.setValue( mine );
			await waitForServerTimeAfter( apiClient, created.edit.newtimestamp );
			await otherApiClient.edit( name, theirs, 'concurrent edit' );
			await EditFormPage.save();

			await expect( EditFormPage.heading ).toHaveText( `Edit conflict: ${ name }` );
			await expect( EditFormPage.conflictExplanation ).toBeDisplayed();
			await expect( EditFormPage.textbox ).toHaveValue( theirs );
			await expect( EditFormPage.conflictTextbox ).toHaveValue( mine );
			const page = await readPage( apiClient, name );
			expect( page.text ).toBe( theirs );
		} );

		it( 'should not create a new page when publishing it blank', async () => {
			await EditFormPage.open( name );
			await EditFormPage.save();

			await expect( EditFormPage.heading ).toHaveText( `Creating ${ name }` );
			await expect( EditFormPage.warningBox ).toHaveText( expect.stringContaining( 'The page you are creating is blank.' ) );
			await expect( EditFormPage.ignoreBlankArticleFlag ).toExist();
			expect( await readPage( apiClient, name ) ).toBeNull();
		} );

		it( 'should publish after previewing', async () => {
			await EditFormPage.open( name );
			await EditFormPage.textbox.setValue( `'''${ content }'''` );
			await EditFormPage.previewButton.click();

			await expect( EditFormPage.preview ).toHaveText( content );
			await expect( EditFormPage.textbox ).toHaveValue( `'''${ content }'''` );
			expect( await readPage( apiClient, name ) ).toBeNull();

			await EditFormPage.save();
			await expect( ArticleViewPage.heading ).toHaveText( name );
			await expect( ArticleViewPage.content ).toHaveText( content );
			const page = await readPage( apiClient, name );
			expect( page.text ).toBe( `'''${ content }'''` );
		} );

		it( 'should render wikitext bold as a b element', async () => {
			await EditFormPage.edit( name, `plain '''${ content }''' plain` );

			await expect( ArticleViewPage.heading ).toHaveText( name );
			await expect( ArticleViewPage.boldText ).toHaveText( content );
			await expect( ArticleViewPage.content ).toHaveText( `plain ${ content } plain` );
		} );

		it( 'should render an internal link and a red link for a missing page', async () => {
			const target = getTestString( 'LinkTarget-' );
			const missing = getTestString( 'MissingTarget-' );
			await apiClient.edit( target, content );

			await EditFormPage.edit( name, `[[${ target }]] and [[${ missing }]]` );

			await expect( ArticleViewPage.heading ).toHaveText( name );
			await expect( ArticleViewPage.link( target ) ).toHaveText( target );
			await expect( ArticleViewPage.link( target ) ).not.toHaveElementClass( 'new' );
			await expect( ArticleViewPage.redLink( missing ) ).toHaveText( missing );
			await expect( ArticleViewPage.redLink( missing ) ).toHaveAttribute( 'href', expect.stringContaining( 'redlink=1' ) );
		} );

		it( 'should render section headings with ids', async () => {
			await EditFormPage.edit( name, '== Alpha heading ==\nalpha\n\n== Beta heading ==\nbeta' );

			await expect( ArticleViewPage.heading ).toHaveText( name );
			await expect( ArticleViewPage.sectionHeading( 'Alpha_heading' ) ).toHaveText( 'Alpha heading' );
			await expect( ArticleViewPage.sectionHeading( 'Beta_heading' ) ).toHaveText( 'Beta heading' );
		} );

		it( 'should redirect a #REDIRECT page and note where it was redirected from', async () => {
			const target = getTestString( 'RedirectTarget-' );
			await apiClient.edit( target, content );

			await EditFormPage.edit( name, `#REDIRECT [[${ target }]]` );
			await expect( ArticleViewPage.redirectTarget ).toHaveText( target );

			await ArticleViewPage.open( name );
			await expect( ArticleViewPage.heading ).toHaveText( target );
			await expect( ArticleViewPage.content ).toHaveText( content );
			await expect( ArticleViewPage.redirectedFrom ).toHaveText( `(Redirected from ${ name })` );
		} );

		it( 'should show the changes as a diff without publishing them', async () => {
			const original = getTestString( 'original-' );
			const changed = getTestString( 'changed-' );
			await apiClient.edit( name, original );

			await EditFormPage.open( name );
			await EditFormPage.textbox.setValue( changed );
			await EditFormPage.diffButton.click();

			await expect( EditFormPage.diff ).toBeDisplayed();
			await expect( EditFormPage.diffDeletedLines ).toBeElementsArrayOfSize( 1 );
			await expect( EditFormPage.diffDeletedLines[ 0 ] ).toHaveText( original );
			await expect( EditFormPage.diffAddedLines[ 0 ] ).toHaveText( changed );
			await expect( EditFormPage.textbox ).toHaveValue( changed );
			const page = await readPage( apiClient, name );
			expect( page.text ).toBe( original );
		} );

		it( 'should leave the page unchanged when the edit is cancelled', async () => {
			await apiClient.edit( name, content );

			await EditFormPage.open( name );
			await EditFormPage.textbox.setValue( getTestString( 'discarded-' ) );
			await EditFormPage.cancelLink.click();

			await expect( ArticleViewPage.heading ).toHaveText( name );
			await expect( ArticleViewPage.content ).toHaveText( content );
			const page = await readPage( apiClient, name );
			expect( page.text ).toBe( content );
		} );

		it( 'should create a new page by following a red link', async () => {
			const missing = getTestString( 'RedLinkTarget-' );
			await apiClient.edit( name, `[[${ missing }]]` );

			await ArticleViewPage.open( name );
			await ArticleViewPage.redLink( missing ).click();

			await expect( EditFormPage.heading ).toHaveText( `Creating ${ missing }` );
			await expect( EditFormPage.newArticleIntro ).toBeDisplayed();
			await EditFormPage.textbox.setValue( content );
			await EditFormPage.save();

			await expect( ArticleViewPage.heading ).toHaveText( missing );
			await expect( ArticleViewPage.content ).toHaveText( content );
			const page = await readPage( apiClient, missing );
			expect( page.text ).toBe( content );
		} );
	} );

	describe( 'as a logged-out user', () => {
		before( async () => {
			await browser.deleteAllCookies();
		} );

		it( 'should warn about and then create a temporary account on edit', async () => {
			name = getTestString( 'PageEditingTemp-' );
			content = getTestString( 'content-' );

			await EditFormPage.open( name );
			await expect( EditFormPage.anonEditWarning ).toHaveText( expect.stringContaining( 'a temporary account will be created for you' ) );
			expect( await browser.execute( () => mw.user.isAnon() ) ).toBe( true );

			await EditFormPage.textbox.setValue( content );
			await EditFormPage.save();

			await expect( ArticleViewPage.heading ).toHaveText( name );
			const tempUserName = await browser.execute( () => mw.config.get( 'wgUserName' ) );
			expect( tempUserName ).toMatch( /^~/ );
			expect( await browser.execute( () => mw.user.isTemp() ) ).toBe( true );
			const page = await readPage( apiClient, name );
			expect( page.user ).toBe( tempUserName );
		} );
	} );
} );
