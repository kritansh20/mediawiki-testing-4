import Page from 'wdio-mediawiki/Page.js';

class UnprotectPage extends Page {
	get reason() {
		return $( '#mwProtect-reason input' );
	}

	get editLevelDropdown() {
		return $( '#mwProtect-level-edit .oo-ui-dropdownWidget-handle' );
	}

	get allowAllUsersOption() {
		return $( '.oo-ui-menuOptionWidget=Allow all users' );
	}

	get submit() {
		return $( '#mw-Protect-submit' );
	}

	async open( title ) {
		return super.openTitle( title, { action: 'protect' } );
	}

	async unprotect( title, reason ) {
		await this.open( title );
		await this.reason.setValue( reason );
		await this.editLevelDropdown.scrollIntoView();
		await this.editLevelDropdown.click();
		await this.allowAllUsersOption.click();
		await this.submit.scrollIntoView();
		await this.submit.click();
		await browser.waitUntil(
			async () => !/[?&]action=protect(?:&|$)/.test( await browser.getUrl() )
		);
	}
}

export default new UnprotectPage();
