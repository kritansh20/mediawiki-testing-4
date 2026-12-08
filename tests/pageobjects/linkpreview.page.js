import Page from 'wdio-mediawiki/Page.js';
import { waitForModuleState } from 'wdio-mediawiki/Util.js';

class LinkPreviewPage extends Page {
	get heading() {
		return $( '#firstHeading' );
	}

	get pagePreview() {
		return $( '.mwe-popups-type-page' );
	}

	get previewExtract() {
		return $( '.mwe-popups-type-page .mwe-popups-extract' );
	}

	get anyPreview() {
		return $( '.mwe-popups' );
	}

	get previewsPreference() {
		return $( 'input[name="wppopups"]' );
	}

	get previewsPreferenceToggle() {
		return $( '#mw-input-wppopups' );
	}

	get savePreferences() {
		return $( '#prefcontrol button' );
	}

	get preferencesSavedNotice() {
		return $( '.mw-preferences-messagebox, .mw-notification-content' );
	}

	link( title ) {
		return $( `#mw-content-text a[title="${ title }"]` );
	}

	async open( title ) {
		await super.openTitle( title, { banner: 'null' } );
		await waitForModuleState( 'ext.popups.main' );
		await this.abandon();
	}

	async dwell( title ) {
		await this.link( title ).moveTo();
		await this.anyPreview.waitForExist();
	}

	async dwellWithoutPreview( title ) {
		await this.link( title ).moveTo();
		// eslint-disable-next-line wdio/no-pause
		await browser.pause( 1000 );
	}

	async abandon() {
		await this.heading.moveTo();
	}

	async disablePreviewsInPreferences() {
		await super.openTitle( 'Special:Preferences', {}, 'mw-prefsection-rendering' );
		await this.previewsPreferenceToggle.waitForDisplayed();
		if ( await this.previewsPreference.isSelected() ) {
			await this.previewsPreferenceToggle.click();
		}
		await this.savePreferences.click();
		await this.preferencesSavedNotice.waitForDisplayed();
	}
}

export default new LinkPreviewPage();
