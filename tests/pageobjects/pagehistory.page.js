import Page from 'wdio-mediawiki/Page.js';
import { waitForModuleState } from 'wdio-mediawiki/Util.js';

class PageHistoryPage extends Page {
	get heading() {
		return $( '#firstHeading' );
	}

	get revisions() {
		return $$( '#pagehistory li[data-mw-revid]' );
	}

	get compareButton() {
		return $( '#mw-history-compare .mw-history-compareselectedversions-button' );
	}

	oldRadio( revId ) {
		return $( `#mw-oldid-${ revId }` );
	}

	diffRadio( revId ) {
		return $( `#mw-diff-${ revId }` );
	}

	revision( revId ) {
		return $( `#pagehistory li[data-mw-revid="${ revId }"]` );
	}

	prevLink( revId ) {
		return this.revision( revId ).$( '.mw-history-histlinks-previous' );
	}

	rollbackLink( revId ) {
		return this.revision( revId ).$( '.mw-rollback-link a' );
	}

	async open( title ) {
		await super.openTitle( title, { action: 'history' } );
	}

	async compare( title, olderRevId, newerRevId ) {
		await this.open( title );
		await this.oldRadio( olderRevId ).click();
		await this.diffRadio( newerRevId ).click();
		await this.compareButton.click();
	}

	get rollbackConfirmButton() {
		return $( '#pagehistory .jquery-confirmable-button-yes' );
	}

	async rollback( title, revId ) {
		await this.open( title );
		await waitForModuleState( 'mediawiki.misc-authed-curate' );
		await this.rollbackLink( revId ).click();
		await this.rollbackConfirmButton.click();
	}
}

export default new PageHistoryPage();
