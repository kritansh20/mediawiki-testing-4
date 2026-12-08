import BlankPage from 'wdio-mediawiki/BlankPage.js';
import LoginPage from 'wdio-mediawiki/LoginPage.js';
import { createApiClient } from 'wdio-mediawiki/Api.js';
import { getTestString, isTargetNotWikitext } from 'wdio-mediawiki/Util.js';
import WatchstarPage from '../pageobjects/watchstar.page.js';
import EditWatchlistPage from '../pageobjects/editwatchlist.page.js';
import EditFormPage from '../pageobjects/editform.page.js';
import WatchlistPage from '../pageobjects/watchlist.page.js';

async function isWatched( client, title ) {
	const response = await client.request( {
		action: 'query',
		prop: 'info',
		inprop: 'watched',
		titles: title,
		formatversion: 2
	} );
	return response.query.pages[ 0 ].watched === true;
}

async function setWatched( client, title, watched ) {
	const tokens = await client.request( { action: 'query', meta: 'tokens', type: 'watch' } );
	const params = {
		action: 'watch',
		titles: title,
		token: tokens.query.tokens.watchtoken
	};
	if ( !watched ) {
		params.unwatch = 1;
	}
	await client.request( params );
}

describe( 'Watchlist actions', () => {
	let adminApi, otherApi, otherUser, otherPassword, name;

	before( async () => {
		adminApi = await createApiClient();
		otherUser = getTestString( 'Watcher-' );
		otherPassword = getTestString();
		await adminApi.createAccount( otherUser, otherPassword );
		otherApi = await createApiClient( { username: otherUser, password: otherPassword } );
	} );

	beforeEach( async function () {
		name = getTestString( 'Watch-' );
		await browser.deleteAllCookies();
		await LoginPage.loginAdmin();
		await BlankPage.open();
		if ( await isTargetNotWikitext( name ) ) {
			this.skip();
		}
		await otherApi.edit( name, getTestString( 'content-' ), 'created by another user' );
	} );

	it( 'should watch a page with the watch star', async () => {
		expect( await isWatched( adminApi, name ) ).toBe( false );

		await WatchstarPage.open( name );
		await WatchstarPage.watch();

		await expect( WatchstarPage.unwatchLink ).toHaveAttribute( 'href', expect.stringContaining( 'action=unwatch' ) );
		await expect( WatchstarPage.notification ).toHaveText( expect.stringContaining( 'have been added to your watchlist' ) );
		await browser.waitUntil( () => isWatched( adminApi, name ), { timeoutMsg: 'page was not added to the watchlist' } );
	} );

	it( 'should unwatch a page with the watch star', async () => {
		await setWatched( adminApi, name, true );

		await WatchstarPage.open( name );
		await expect( WatchstarPage.unwatchItem ).toExist();
		await WatchstarPage.unwatch();

		await expect( WatchstarPage.watchLink ).toHaveAttribute( 'href', expect.stringContaining( 'action=watch' ) );
		await expect( WatchstarPage.notification ).toHaveText( expect.stringContaining( 'have been removed from your watchlist' ) );
		await browser.waitUntil( async () => !( await isWatched( adminApi, name ) ), { timeoutMsg: 'page was not removed from the watchlist' } );
	} );

	it( 'should follow the "Watch this page" checkbox when publishing an edit', async () => {
		await EditFormPage.edit( name, getTestString( 'unwatched-edit-' ), { watch: false } );
		await expect( WatchstarPage.heading ).toHaveText( name );
		expect( await isWatched( adminApi, name ) ).toBe( false );

		await EditFormPage.open( name );
		await expect( WatchstarPage.watchItem ).toExist();
		await EditFormPage.textbox.setValue( getTestString( 'watched-edit-' ) );
		await EditFormPage.save( { watch: true } );
		await expect( WatchstarPage.heading ).toHaveText( name );

		await expect( WatchstarPage.unwatchItem ).toExist();
		expect( await isWatched( adminApi, name ) ).toBe( true );
	} );

	it( 'should show an edit by another user on Special:Watchlist', async () => {
		const watched = getTestString( 'WatchedByOther-' );
		await setWatched( otherApi, watched, true );
		expect( await isWatched( otherApi, watched ) ).toBe( true );
		await adminApi.edit( watched, getTestString( 'admin-edit-' ), 'edit for the watchlist' );

		await browser.deleteAllCookies();
		await LoginPage.login( otherUser, otherPassword );

		await browser.waitUntil( async () => {
			await WatchlistPage.open();
			const titles = await WatchlistPage.titles.map( ( title ) => title.getText() );
			return titles.includes( watched );
		}, { timeout: 20000, timeoutMsg: 'edit did not appear on Special:Watchlist' } );
	} );

	it( 'should list and remove a watched page on Special:EditWatchlist', async () => {
		await setWatched( adminApi, name, true );

		await EditWatchlistPage.open( name );
		await expect( EditWatchlistPage.title( name ) ).toExist();

		await EditWatchlistPage.remove( name );

		const { successMessage } = EditWatchlistPage;
		await expect( successMessage ).toHaveText( expect.stringContaining( 'A single page was removed' ) );
		await expect( successMessage ).toHaveText( expect.stringContaining( name ) );
		await expect( EditWatchlistPage.title( name ) ).not.toExist();
		expect( await isWatched( adminApi, name ) ).toBe( false );
	} );

	it( 'should also watch the talk page when watching a page', async () => {
		const talk = `Talk:${ name }`;
		expect( await isWatched( adminApi, talk ) ).toBe( false );

		await WatchstarPage.open( name );
		await WatchstarPage.watch();

		await WatchstarPage.open( talk );
		await expect( WatchstarPage.unwatchItem ).toExist();
		expect( await isWatched( adminApi, talk ) ).toBe( true );
	} );
} );
