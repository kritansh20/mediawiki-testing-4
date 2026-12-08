import BlankPage from 'wdio-mediawiki/BlankPage.js';
import LoginPage from 'wdio-mediawiki/LoginPage.js';
import { createApiClient } from 'wdio-mediawiki/Api.js';
import { getTestString } from 'wdio-mediawiki/Util.js';
import EditPage from '../pageobjects/edit.page.js';
import ProtectPage from '../pageobjects/protect.page.js';
import MovePage from '../pageobjects/move.page.js';
import PageViewPage from '../pageobjects/pageview.page.js';
import PurgePage from '../pageobjects/purge.page.js';
import UnprotectPage from '../pageobjects/unprotect.page.js';
import WhatLinksHerePage from '../pageobjects/whatlinkshere.page.js';

describe( 'Page actions', () => {
	let apiClient, name, content;

	async function pageInfo( title ) {
		const response = await apiClient.request( {
			action: 'query',
			prop: 'info',
			titles: title,
			curtimestamp: 1,
			formatversion: 2
		} );
		return { ...response.query.pages[ 0 ], curtimestamp: response.curtimestamp };
	}

	async function createUser() {
		const username = getTestString( 'PageActionsUser-' );
		const password = getTestString();
		await apiClient.createAccount( username, password );
		return { username, password };
	}

	async function protectForAdmins( title ) {
		await apiClient.request( {
			action: 'protect',
			title,
			protections: 'edit=sysop|move=sysop',
			reason: 'protect for unprotect',
			token: await apiClient.getEditToken()
		} );
	}

	before( async () => {
		apiClient = await createApiClient();
	} );

	beforeEach( async () => {
		await browser.deleteAllCookies();
		await LoginPage.loginAdmin();
		await BlankPage.open();
		name = getTestString( 'PageActions-' );
		content = getTestString( 'content-' );
	} );

	it( 'should move a page to a new title', async () => {
		const newName = getTestString( 'PageActionsMoved-' );
		await apiClient.edit( name, content, 'create for move' );

		await MovePage.move( name, newName, 'move reason' );

		await expect( MovePage.heading ).toHaveText( 'Move succeeded' );
		await expect( MovePage.resultMessage ).toHaveText(
			expect.stringContaining( `"${ name }" has been moved to "${ newName }"` )
		);
		await PageViewPage.open( newName );
		await expect( PageViewPage.heading ).toHaveText( newName );
		await expect( PageViewPage.displayedContent ).toHaveText( content );
	} );

	it( 'should leave a redirect behind when moving a page', async () => {
		const newName = getTestString( 'PageActionsMoved-' );
		await apiClient.edit( name, content, 'create for move' );

		await MovePage.move( name, newName, 'move with redirect' );

		await expect( MovePage.resultMessage ).toHaveText( expect.stringContaining( 'A redirect has been created.' ) );
		await PageViewPage.open( name );
		await expect( PageViewPage.heading ).toHaveText( newName );
		await expect( PageViewPage.redirectedFrom ).toHaveText( `(Redirected from ${ name })` );
		await expect( PageViewPage.displayedContent ).toHaveText( content );
	} );

	it( 'should move a page without leaving a redirect', async () => {
		const newName = getTestString( 'PageActionsMoved-' );
		await apiClient.edit( name, content, 'create for move' );

		await MovePage.move( name, newName, 'move without redirect', { leaveRedirect: false } );

		await expect( MovePage.resultMessage ).toHaveText(
			expect.stringContaining( 'The creation of a redirect has been suppressed.' )
		);
		await PageViewPage.open( name );
		await expect( PageViewPage.heading ).toHaveText( name );
		await expect( PageViewPage.missingPageNotice ).toBeDisplayed();
		expect( ( await pageInfo( name ) ).missing ).toBe( true );
	} );

	it( 'should move the talk page together with the page', async () => {
		const newName = getTestString( 'PageActionsMoved-' );
		const talkContent = getTestString( 'talk-content-' );
		await apiClient.edit( name, content, 'create for move' );
		await apiClient.edit( `Talk:${ name }`, talkContent, 'create talk for move' );

		await MovePage.open( name );
		await expect( MovePage.moveTalk ).toBeSelected();
		await MovePage.move( name, newName, 'move with talk page' );

		await expect( MovePage.resultMessage ).toHaveText(
			expect.stringContaining( `The page Talk:${ name } has been moved to Talk:${ newName }.` )
		);
		await PageViewPage.open( `Talk:${ newName }`, { redirect: 'no' } );
		await expect( PageViewPage.heading ).toHaveText( `Talk:${ newName }` );
		await expect( PageViewPage.displayedContent ).toHaveText( talkContent );
	} );

	it( 'should prevent a non-admin user from editing a protected page', async () => {
		const user = await createUser();
		await apiClient.edit( name, content, 'create for protect' );

		await ProtectPage.protect( name, 'protect reason' );
		await browser.deleteAllCookies();
		await LoginPage.login( user.username, user.password );

		await EditPage.openForEditing( name );
		await expect( EditPage.heading ).toHaveText( `View source for ${ name }` );
		await expect( EditPage.save ).not.toExist();
	} );

	it( 'should let a non-admin user edit again after unprotecting', async () => {
		const user = await createUser();
		const newContent = getTestString( 'unprotected-content-' );
		await apiClient.edit( name, content, 'create for unprotect' );
		await protectForAdmins( name );

		await UnprotectPage.unprotect( name, 'unprotect reason' );
		await browser.deleteAllCookies();
		await LoginPage.login( user.username, user.password );

		await EditPage.edit( name, newContent );
		await expect( EditPage.heading ).toHaveText( name );
		await expect( EditPage.displayedContent ).toHaveText( newContent );
	} );

	it( 'should purge a page through the purge action', async () => {
		await apiClient.edit( name, content, 'create for purge' );
		const before = await pageInfo( name );
		await browser.waitUntil(
			async () => ( await pageInfo( name ) ).curtimestamp > before.touched,
			{ timeoutMsg: 'server clock did not advance past page_touched' }
		);

		await PurgePage.open( name );
		await expect( PurgePage.prompt ).toHaveText( 'Purge the cache of this page?' );
		await PurgePage.purge( name );

		await expect( PageViewPage.heading ).toHaveText( name );
		await expect( PageViewPage.displayedContent ).toHaveText( content );
		expect( ( await pageInfo( name ) ).touched > before.touched ).toBe( true );
	} );

	it( 'should list a linking page on Special:WhatLinksHere', async () => {
		const linkingName = getTestString( 'PageActionsLinking-' );
		await apiClient.edit( name, content, 'create link target' );
		await apiClient.edit( linkingName, `[[${ name }]]`, 'create linking page' );
		await browser.waitUntil( async () => {
			const response = await apiClient.request( {
				action: 'query',
				list: 'backlinks',
				bltitle: name,
				formatversion: 2
			} );
			return response.query.backlinks.some( ( link ) => link.title === linkingName );
		}, { timeoutMsg: 'link was never recorded' } );

		await WhatLinksHerePage.open( name );

		await expect( WhatLinksHerePage.heading ).toHaveText( expect.stringContaining( name ) );
		await expect( WhatLinksHerePage.linkingPage( linkingName ) ).toBeDisplayed();
	} );
} );
