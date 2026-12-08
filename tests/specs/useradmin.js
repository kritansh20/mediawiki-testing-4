import LoginPage from 'wdio-mediawiki/LoginPage.js';
import { createApiClient } from 'wdio-mediawiki/Api.js';
import { getTestString } from 'wdio-mediawiki/Util.js';
import BlockPage from '../pageobjects/block.page.js';
import EditPage from '../pageobjects/edit.page.js';
import UserAdminPage from '../pageobjects/useradmin.page.js';

describe( 'User administration', () => {
	let apiClient, username, password;

	before( async () => {
		apiClient = await createApiClient();
	} );

	beforeEach( async () => {
		await browser.deleteAllCookies();
		username = getTestString( 'UserAdmin-' );
		password = getTestString();
		await apiClient.createAccount( username, password );
	} );

	it( 'should let an admin block a user', async () => {
		await LoginPage.loginAdmin();

		await BlockPage.block( username, '1 day', getTestString( 'reason-' ) );

		await expect( BlockPage.messages ).toHaveText( expect.stringContaining( 'Block added' ) );
		const blocks = await apiClient.request( { action: 'query', list: 'blocks', bkusers: username, formatversion: 2 } );
		expect( blocks.query.blocks.length ).toBe( 1 );
	} );

	it( 'should stop a blocked user from editing', async () => {
		const title = getTestString( 'UserAdmin-blocked-edit-' );
		await apiClient.blockUser( username, '1 day' );

		await LoginPage.login( username, password );
		await EditPage.openForEditing( title );

		await expect( UserAdminPage.heading ).toHaveText( 'Permission error' );
		await expect( UserAdminPage.content ).toHaveText( expect.stringContaining( 'Your username or IP address has been blocked.' ) );
		expect( await EditPage.save.isExisting() ).toBe( false );
	} );

	it( 'should restore editing after an admin unblocks the user', async () => {
		const title = getTestString( 'UserAdmin-unblocked-edit-' );
		const content = getTestString( 'unblocked content ' );
		await apiClient.blockUser( username, '1 day' );

		await LoginPage.loginAdmin();
		await UserAdminPage.unblock( username, getTestString( 'unblock-' ) );
		await expect( UserAdminPage.content ).toHaveText( expect.stringContaining( `${ username } has been unblocked.` ) );

		await browser.deleteAllCookies();
		await LoginPage.login( username, password );
		await EditPage.edit( title, content );

		await expect( EditPage.heading ).toHaveText( title );
		await expect( EditPage.displayedContent ).toHaveText( content );
	} );

	it( 'should grant a group through Special:UserRights', async () => {
		await LoginPage.loginAdmin();

		await UserAdminPage.addToGroup( username, 'bot', getTestString( 'rights-' ) );

		await UserAdminPage.openUserRights( username );
		await expect( UserAdminPage.groupCheckbox( 'sysop' ) ).toBeSelected();
		await UserAdminPage.openListUsers( 'bot', username );
		await expect( UserAdminPage.listUsersEntry( username ) ).toHaveText( expect.stringContaining( 'bot' ) );
	} );

	it( 'should list only members of the selected group in Special:ListUsers', async () => {
		const otherUsername = getTestString( 'UserAdmin-other-' );
		await apiClient.createAccount( otherUsername, password );
		await apiClient.addUserToGroup( username, 'bot' );

		await UserAdminPage.openListUsers( 'bot', username );
		await expect( UserAdminPage.listUsersEntry( username ) ).toExist();

		await UserAdminPage.openListUsers( 'bot', otherUsername );
		await expect( UserAdminPage.listUsersEntry( otherUsername ) ).not.toExist();

		await UserAdminPage.openListUsers( '', otherUsername );
		await expect( UserAdminPage.listUsersEntry( otherUsername ) ).toExist();
	} );

	it( 'should show an active block in Special:BlockList', async () => {
		await apiClient.blockUser( username, '1 day' );

		await UserAdminPage.openBlockList( username );

		await expect( UserAdminPage.blockListRow( username ) ).toHaveText( expect.stringContaining( 'browser test' ) );
	} );
} );
