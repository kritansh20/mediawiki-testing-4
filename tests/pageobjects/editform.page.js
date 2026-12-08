import Page from 'wdio-mediawiki/Page.js';
import { waitForModuleState } from 'wdio-mediawiki/Util.js';

class EditFormPage extends Page {
	get heading() {
		return $( '#firstHeading' );
	}

	get textbox() {
		return $( '#wpTextbox1' );
	}

	get conflictTextbox() {
		return $( '#wpTextbox2' );
	}

	get conflictExplanation() {
		return $( '.mw-explainconflict' );
	}

	get summary() {
		return $( '#wpSummary' );
	}

	get minorEdit() {
		return $( '#wpMinoredit' );
	}

	get watchThis() {
		return $( '#wpWatchthis' );
	}

	get saveButton() {
		return $( '#wpSave' );
	}

	get previewButton() {
		return $( '#wpPreview' );
	}

	get diffButton() {
		return $( '#wpDiff' );
	}

	get cancelLink() {
		return $( '#mw-editform-cancel' );
	}

	get preview() {
		return $( '#wikiPreview .mw-parser-output' );
	}

	get diff() {
		return $( '#wikiDiff' );
	}

	get diffDeletedLines() {
		return $$( '#wikiDiff .diff-deletedline' );
	}

	get diffAddedLines() {
		return $$( '#wikiDiff .diff-addedline' );
	}

	get warningBox() {
		return $( '#mw-content-text .cdx-message--warning' );
	}

	get ignoreBlankArticleFlag() {
		return $( 'input[name="wpIgnoreBlankArticle"]' );
	}

	get anonEditWarning() {
		return $( '.mw-anon-edit-warning' );
	}

	get newArticleIntro() {
		return $( '.mw-newarticletext' );
	}

	async open( title, query = {} ) {
		await super.openTitle( title, { action: 'edit', vehidebetadialog: 1, hidewelcomedialog: 1, ...query } );
		await waitForModuleState( 'mediawiki.base' );
		await this.textbox.waitForDisplayed();
	}

	async openSection( title, section ) {
		await this.open( title, { section } );
	}

	async save( { summary, minor, watch } = {} ) {
		if ( summary !== undefined ) {
			await this.summary.setValue( summary );
		}
		if ( minor !== undefined && await this.minorEdit.isSelected() !== minor ) {
			await this.minorEdit.click();
		}
		if ( watch !== undefined && await this.watchThis.isSelected() !== watch ) {
			await this.watchThis.click();
		}
		await this.saveButton.click();
	}

	async edit( title, content, options = {} ) {
		await this.open( title );
		await this.textbox.setValue( content );
		await this.save( options );
	}
}

export default new EditFormPage();
