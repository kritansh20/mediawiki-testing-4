import CreateAccountPage from 'wdio-mediawiki/CreateAccountPage.js';
import LoginPage from 'wdio-mediawiki/LoginPage.js';
import LogoutPage from 'wdio-mediawiki/LogoutPage.js';
import { createApiClient } from 'wdio-mediawiki/Api.js';
import { getTestString } from 'wdio-mediawiki/Util.js';
import AccountsPage from '../pageobjects/accounts.page.js';
import PreferencesPage from '../pageobjects/preferences.page.js';
import EditPage from '../pageobjects/edit.page.js';

describe( 'Accounts and preferences', () => {
	let apiClient, username, password;

	before( async () => {
		apiClient = await createApiClient();
	} );

	beforeEach( async () => {
		await browser.deleteAllCookies();
		username = getTestString( 'Accounts-' );
		password = getTestString();
	} );

	describe( 'Signup', () => {
		it( 'should refuse signup when the confirmation password does not match', async () => {
			await CreateAccountPage.open();
			await CreateAccountPage.username.setValue( username );
			await CreateAccountPage.password.setValue( password );
			await CreateAccountPage.confirmPassword.setValue( getTestString() );
			await CreateAccountPage.create.click();

			await expect( AccountsPage.retypeValidationMessage ).toHaveText( 'The passwords you entered do not match.' );
			const users = await apiClient.request( { action: 'query', list: 'users', ususers: username, formatversion: 2 } );
			expect( users.query.users[ 0 ].missing ).toBe( true );
		} );

		it( 'should refuse signup with a username that is already taken', async () => {
			await apiClient.createAccount( username, password );

			await AccountsPage.submitSignup( username, getTestString() );

			await expect( AccountsPage.formError ).toHaveText( expect.stringContaining( 'Username entered already in use.' ) );
			await expect( CreateAccountPage.heading ).toHaveText( 'Create account' );
		} );

		it( 'should refuse signup with a password that is too short or too common', async () => {
			await AccountsPage.submitSignup( username, 'ab1' );
			await expect( AccountsPage.formError ).toHaveText( 'Passwords must be at least 8 characters.' );

			await AccountsPage.submitSignup( username, 'password' );
			await expect( AccountsPage.formError ).toHaveText( expect.stringContaining( 'The password entered is in a list of very commonly used passwords.' ) );

			await expect( CreateAccountPage.heading ).toHaveText( 'Create account' );
			const users = await apiClient.request( { action: 'query', list: 'users', ususers: username, formatversion: 2 } );
			expect( users.query.users[ 0 ].missing ).toBe( true );
		} );
	} );

	describe( 'Session', () => {
		it( 'should show an error when logging in with a wrong password', async () => {
			await apiClient.createAccount( username, password );

			await LoginPage.open();
			await LoginPage.username.setValue( username );
			await LoginPage.password.setValue( getTestString() );
			await LoginPage.loginButton.click();

			await expect( AccountsPage.formError ).toHaveText( 'Incorrect username or password entered. Please try again.' );
			expect( await AccountsPage.getLoggedInUserName() ).toBeNull();
		} );

		it( 'should be able to log out', async () => {
			await apiClient.createAccount( username, password );
			await LoginPage.login( username, password );

			await LogoutPage.logout();

			expect( await AccountsPage.getLoggedInUserName() ).toBeNull();
			await expect( AccountsPage.loginLink ).toExist();
		} );

		it( 'should let a new user create their user page and user talk page', async () => {
			await apiClient.createAccount( username, password );
			await LoginPage.login( username, password );
			const userPageText = getTestString( 'User page ' );
			const talkPageText = getTestString( 'Talk page ' );

			await AccountsPage.openUserPage( username );
			await expect( AccountsPage.missingPageNotice ).toExist();
			await EditPage.edit( `User:${ username }`, userPageText );
			await expect( AccountsPage.heading ).toHaveText( `User:${ username }` );
			await expect( AccountsPage.displayedContent ).toHaveText( userPageText );

			await AccountsPage.openUserTalkPage( username );
			await expect( AccountsPage.missingPageNotice ).toExist();
			await EditPage.edit( `User_talk:${ username }`, talkPageText );
			await expect( AccountsPage.heading ).toHaveText( `User talk:${ username }` );
			await expect( AccountsPage.displayedContent ).toHaveText( talkPageText );
		} );
	} );

	describe( 'Preferences', () => {
		beforeEach( async () => {
			await apiClient.createAccount( username, password );
			await LoginPage.login( username, password );
		} );

		it( 'should switch the skin to legacy Vector', async () => {
			await expect( PreferencesPage.bodyElement ).toHaveElementClass( 'skin-vector-2022' );

			await PreferencesPage.setSkin( 'vector' );
			await PreferencesPage.open( 'rendering' );

			await expect( PreferencesPage.bodyElement ).toHaveElementClass( 'skin-vector-legacy' );
			await expect( PreferencesPage.skinRadio( 'vector' ) ).toBeSelected();
		} );

		it( 'should switch the interface language', async () => {
			await PreferencesPage.setLanguage( 'de', 'Deutsch' );
			await PreferencesPage.open( 'personal' );

			await expect( PreferencesPage.htmlElement ).toHaveAttribute( 'lang', 'de' );
			await expect( AccountsPage.heading ).toHaveText( 'Einstellungen' );
		} );

		it( 'should apply the chosen time zone and date format to timestamps', async () => {
			const title = getTestString( 'Accounts-timestamp-' );
			const userClient = await createApiClient( { username, password } );
			await userClient.edit( title, getTestString(), 'timestamp check' );
			const revisions = await userClient.request( {
				action: 'query', prop: 'revisions', titles: title, rvprop: 'timestamp', formatversion: 2
			} );
			const utc = new Date( revisions.query.pages[ 0 ].revisions[ 0 ].timestamp );
			const kolkataTime = new Date( utc.getTime() + 330 * 60 * 1000 );
			const kolkata = kolkataTime.toISOString().slice( 0, 19 );

			await PreferencesPage.setDateFormatAndTimezone( 'ISO 8601', 'Asia/Kolkata' );
			await PreferencesPage.open( 'rendering' );

			await expect( PreferencesPage.dateFormatRadio( 'ISO 8601' ) ).toBeSelected();
			expect( await PreferencesPage.getUserOption( 'timecorrection' ) )
				.toBe( 'ZoneInfo|330|Asia/Kolkata' );
			await AccountsPage.openHistory( title );
			await expect( AccountsPage.displayedHistory )
				.toHaveText( expect.stringContaining( kolkata ) );
		} );

		it( 'should keep a saved preference after logging out and back in', async () => {
			await PreferencesPage.open( 'rendering' );
			await expect( PreferencesPage.dateFormatRadio( 'dmy' ) ).not.toBeSelected();

			await PreferencesPage.selectDateFormat( 'dmy' );
			await PreferencesPage.save();
			await LogoutPage.logout();
			await LoginPage.login( username, password );
			await PreferencesPage.open( 'rendering' );

			await expect( PreferencesPage.dateFormatRadio( 'dmy' ) ).toBeSelected();
			expect( await PreferencesPage.getUserOption( 'date' ) ).toBe( 'dmy' );
		} );
	} );
} );
