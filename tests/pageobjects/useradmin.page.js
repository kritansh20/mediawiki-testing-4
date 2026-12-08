import Page from 'wdio-mediawiki/Page.js';

class UserAdminPage extends Page {
	get heading() {
		return $( '#firstHeading' );
	}

	get content() {
		return $( '#mw-content-text' );
	}

	get unblockReason() {
		return $( 'input[name="wpReason"]' );
	}

	get unblockSubmit() {
		return $( '#mw-content-text form button[type="submit"]' );
	}

	get userRightsReason() {
		return $( '#wpReason input' );
	}

	get userRightsSubmit() {
		return $( 'button[name="saveusergroups"]' );
	}

	get blockListTable() {
		return $( '.mw-blocklist' );
	}

	groupCheckbox( group ) {
		return $( `#wpGroup-${ group } input` );
	}

	listUsersEntry( username ) {
		return this.content.$( `li*=${ username }` );
	}

	blockListRow( username ) {
		return this.blockListTable.$( `tr*=${ username }` );
	}

	async unblock( username, reason ) {
		await super.openTitle( `Special:Unblock/${ username }` );
		await this.unblockReason.setValue( reason );
		await this.unblockSubmit.click();
	}

	async addToGroup( username, group, reason ) {
		await super.openTitle( `Special:UserRights/${ username }` );
		await this.groupCheckbox( group ).click();
		await this.userRightsReason.setValue( reason );
		const documentOrigin = await browser.execute( () => performance.timeOrigin );
		await this.userRightsSubmit.click();
		await browser.waitUntil(
			async () => await browser.execute(
				( previous ) => performance.timeOrigin !== previous &&
					document.readyState === 'complete',
				documentOrigin
			),
			{ timeout: 15000, timeoutMsg: 'Saving user groups did not load a new page' }
		);
	}

	async openUserRights( username ) {
		await super.openTitle( `Special:UserRights/${ username }` );
	}

	async openListUsers( group, username ) {
		await super.openTitle( 'Special:ListUsers', { group, username, limit: 500 } );
	}

	async openBlockList( username ) {
		await super.openTitle( 'Special:BlockList', { wpTarget: username } );
	}
}

export default new UserAdminPage();
