import Page from 'wdio-mediawiki/Page.js';

class PurgePage extends Page {
	get prompt() {
		return $( '#mw-input-wpintro' );
	}

	get submit() {
		return $( '.mw-htmlform-submit button[type="submit"]' );
	}

	async open( title ) {
		return super.openTitle( title, { action: 'purge' } );
	}

	async purge( title ) {
		await this.open( title );
		await this.submit.click();
		await browser.waitUntil(
			async () => !/[?&]action=purge(?:&|$)/.test( await browser.getUrl() )
		);
	}
}

export default new PurgePage();
