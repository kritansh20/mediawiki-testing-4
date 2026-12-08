import Page from 'wdio-mediawiki/Page.js';

class SpecialPagesPage extends Page {
	get changesList() {
		return $( '.mw-changeslist' );
	}

	get newPagesList() {
		return $( '#mw-content-text ul' );
	}

	get allPagesList() {
		return $( '.mw-allpages-body' );
	}

	get articleCount() {
		return $( '.mw-statistics-articles .mw-statistics-numbers' );
	}

	get pageCount() {
		return $( '.mw-statistics-pages .mw-statistics-numbers' );
	}

	get editCount() {
		return $( '.mw-statistics-edits .mw-statistics-numbers' );
	}

	changesListTitle( name ) {
		return this.changesList.$( `=${ name }` );
	}

	newPagesTitle( name ) {
		return this.newPagesList.$( `=${ name }` );
	}

	allPagesTitle( name ) {
		return this.allPagesList.$( `=${ name }` );
	}

	async openRecentChanges( namespace ) {
		await super.openTitle( 'Special:RecentChanges', { namespace, hidebots: 0, days: 1, limit: 500 } );
		await this.changesList.waitForDisplayed();
	}

	async openNewPages() {
		await super.openTitle( 'Special:NewPages', { namespace: 0, limit: 500 } );
	}

	async openRandomPage() {
		await super.openTitle( 'Special:RandomPage' );
	}

	async openAllPages( from ) {
		await super.openTitle( 'Special:AllPages', { from } );
	}

	async openStatistics() {
		await super.openTitle( 'Special:Statistics' );
	}

	async getCount( element ) {
		return Number( ( await element.getText() ).replace( /\D/g, '' ) );
	}

	async getPageInfo() {
		return browser.execute( () => ( {
			namespace: mw.config.get( 'wgNamespaceNumber' ),
			articleId: mw.config.get( 'wgArticleId' ),
			title: mw.config.get( 'wgPageName' ),
			canonicalSpecial: mw.config.get( 'wgCanonicalSpecialPageName' )
		} ) );
	}
}

export default new SpecialPagesPage();
