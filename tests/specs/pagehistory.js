import BlankPage from 'wdio-mediawiki/BlankPage.js';
import { createApiClient } from 'wdio-mediawiki/Api.js';
import LoginPage from 'wdio-mediawiki/LoginPage.js';
import { getTestString, isTargetNotWikitext } from 'wdio-mediawiki/Util.js';
import PageHistoryPage from '../pageobjects/pagehistory.page.js';
import DiffPage from '../pageobjects/diff.page.js';

describe( 'Page history and diffs', () => {
	let name, apiClient;

	async function createRevisions( title, contents ) {
		const revIds = [];
		for ( const text of contents ) {
			const response = await apiClient.edit( title, text, getTestString( 'summary-' ) );
			revIds.push( response.edit.newrevid );
		}
		return revIds;
	}

	async function setRollbackConfirmation( value ) {
		await apiClient.request( {
			action: 'options',
			change: value === undefined ? 'showrollbackconfirmation' : `showrollbackconfirmation=${ value }`,
			token: await apiClient.getEditToken()
		} );
	}

	before( async () => {
		apiClient = await createApiClient();

		await LoginPage.loginAdmin();
	} );

	after( async () => {
		await setRollbackConfirmation();
	} );

	beforeEach( async function () {
		name = getTestString( 'History-' );

		await BlankPage.open();
		if ( await isTargetNotWikitext( name ) ) {
			this.skip();
		}
	} );

	it( 'should compare two revisions selected in the history', async () => {
		const [ first, second ] = await createRevisions( name, [
			getTestString( 'first-' ),
			getTestString( 'second-' ),
			getTestString( 'third-' )
		] );

		await PageHistoryPage.compare( name, first, second );

		await expect( DiffPage.olderRevisionHeader ).toHaveText( expect.stringContaining( 'Revision as of' ) );
		await expect( DiffPage.olderRevisionLink ).toHaveAttribute( 'href', expect.stringContaining( `oldid=${ first }` ) );
		await expect( DiffPage.newerRevisionHeader ).toHaveText( expect.stringContaining( 'Revision as of' ) );
		await expect( DiffPage.newerRevisionLink ).toHaveAttribute( 'href', expect.stringContaining( `oldid=${ second }` ) );
	} );

	it( 'should show an old revision with its notice and old content', async () => {
		const oldContent = getTestString( 'old-content-' );
		const newContent = getTestString( 'new-content-' );
		const [ oldRev ] = await createRevisions( name, [ oldContent, newContent ] );

		await DiffPage.openRevision( name, oldRev );

		await expect( DiffPage.revisionInfo ).toHaveText( expect.stringContaining( 'Revision as of' ) );
		await expect( DiffPage.displayedContent ).toHaveText( expect.stringContaining( oldContent ) );
		await expect( DiffPage.displayedContent ).not.toHaveText( expect.stringContaining( newContent ) );
	} );

	it( 'should roll back edits made by another user after confirming', async () => {
		const originalContent = getTestString( 'original-' );
		const username = getTestString( 'Rollback-user-' );
		const password = getTestString();
		await apiClient.edit( name, originalContent, 'create for rollback' );
		await apiClient.createAccount( username, password );
		const otherClient = await createApiClient( { username, password } );
		await otherClient.edit( name, getTestString( 'vandalism-one-' ), 'other user edit one' );
		const response = await otherClient.edit( name, getTestString( 'vandalism-two-' ), 'other user edit two' );

		await setRollbackConfirmation( '1' );

		await PageHistoryPage.rollback( name, response.edit.newrevid );

		await expect( DiffPage.heading ).toHaveText( 'Action complete' );
		await expect( DiffPage.rollbackMessage ).toHaveText( expect.stringContaining( `Reverted edits by ${ username }` ) );
		await DiffPage.openPage( name );
		await expect( DiffPage.displayedContent ).toHaveText( originalContent );
	} );

	it( 'should list one history entry per edit', async () => {
		const edits = [
			getTestString( 'one-' ),
			getTestString( 'two-' ),
			getTestString( 'three-' ),
			getTestString( 'four-' )
		];
		await createRevisions( name, edits );

		await PageHistoryPage.open( name );

		await expect( PageHistoryPage.revisions ).toBeElementsArrayOfSize( edits.length );
	} );

	it( 'should mark added and removed lines distinctly in a diff', async () => {
		const keptLine = getTestString( 'kept-' );
		const removedLine = getTestString( 'removed-' );
		const addedLine = getTestString( 'added-' );
		const [ oldRev, newRev ] = await createRevisions( name, [
			`${ keptLine }\n${ removedLine }`,
			`${ keptLine }\n${ addedLine }`
		] );

		await DiffPage.open( name, oldRev, newRev );

		await expect( DiffPage.deletedLines ).toBeElementsArrayOfSize( 1 );
		await expect( DiffPage.addedLines ).toBeElementsArrayOfSize( 1 );
		await expect( DiffPage.deletedLine ).toHaveText( removedLine );
		await expect( DiffPage.addedLine ).toHaveText( addedLine );
		await expect( DiffPage.deletedLineDeletion ).toExist();
		await expect( DiffPage.addedLineInsertion ).toExist();
		await expect( DiffPage.unchangedLine ).toHaveText( keptLine );
	} );

	it( 'should open the diff with the preceding revision from the "prev" link', async () => {
		const [ first, second ] = await createRevisions( name, [
			getTestString( 'first-' ),
			getTestString( 'second-' ),
			getTestString( 'third-' )
		] );

		await PageHistoryPage.open( name );
		await PageHistoryPage.prevLink( second ).click();

		await expect( DiffPage.olderRevisionLink ).toHaveAttribute( 'href', expect.stringContaining( `oldid=${ first }` ) );
		await expect( DiffPage.newerRevisionLink ).toHaveAttribute( 'href', expect.stringContaining( `oldid=${ second }` ) );
	} );

	it( 'should step to the next edit from a diff', async () => {
		const [ first, second, third ] = await createRevisions( name, [
			getTestString( 'first-' ),
			getTestString( 'second-' ),
			getTestString( 'third-' )
		] );

		await DiffPage.open( name, first, second );
		await DiffPage.newerEditLink.click();

		await expect( DiffPage.olderRevisionLink ).toHaveAttribute( 'href', expect.stringContaining( `oldid=${ second }` ) );
		await expect( DiffPage.newerRevisionLink ).toHaveAttribute( 'href', expect.stringContaining( `oldid=${ third }` ) );
		await expect( DiffPage.newerRevisionHeader ).toHaveText( expect.stringContaining( 'Latest revision as of' ) );
		await expect( DiffPage.newerEditLink ).not.toExist();
	} );

	it( 'should report the total number of edits on the page information page', async () => {
		const edits = [
			getTestString( 'one-' ),
			getTestString( 'two-' ),
			getTestString( 'three-' )
		];
		await createRevisions( name, edits );

		await DiffPage.openInfo( name );

		await expect( DiffPage.pageInfoEditCount ).toHaveText( String( edits.length ) );
	} );
} );
