import Page from 'wdio-mediawiki/Page.js';
import CreateAccountPage from 'wdio-mediawiki/CreateAccountPage.js';
import { waitForModuleState } from 'wdio-mediawiki/Util.js';

class AccountsPage extends Page {
	get formError() {
		return $( '#mw-content-text .cdx-message--error' );
	}

	get retypeValidationMessage() {
		return $( '.cdx-field:has(#wpRetype) .cdx-field__validation-message .cdx-message__content' );
	}

	get heading() {
		return $( '#firstHeading' );
	}

	get editTab() {
		return $( '#ca-edit' );
	}

	get missingPageNotice() {
		return $( '.noarticletext' );
	}

	get displayedContent() {
		return $( '#mw-content-text .mw-parser-output' );
	}

	get displayedHistory() {
		return $( '#pagehistory' );
	}

	get loginLink() {
		return $( '#pt-login-2 a' );
	}

	async submitSignup( username, password ) {
		await CreateAccountPage.open();
		await waitForModuleState( 'mediawiki.special.createaccount', 'ready', 10000 );
		await CreateAccountPage.username.setValue( username );
		await CreateAccountPage.password.setValue( password );
		await CreateAccountPage.confirmPassword.setValue( password );
		await browser.keys( 'Enter' );
	}

	async openUserPage( username ) {
		await super.openTitle( `User:${ username }` );
	}

	async openUserTalkPage( username ) {
		await super.openTitle( `User_talk:${ username }` );
	}

	async openHistory( title ) {
		await super.openTitle( title, { action: 'history' } );
	}

	async getLoggedInUserName() {
		return browser.execute( () => mw.config.get( 'wgUserName' ) );
	}
}

export default new AccountsPage();
