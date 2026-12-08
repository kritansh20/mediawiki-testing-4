import Page from 'wdio-mediawiki/Page.js';

class EditHistoryPage extends Page {
	get revisions() {
		return $$( '#pagehistory li[data-mw-revid]' );
	}

	comment( revision ) {
		return revision.$( '.comment' );
	}

	minorFlag( revision ) {
		return revision.$( 'abbr.minoredit' );
	}

	author( revision ) {
		return revision.$( '.history-user .mw-userlink' );
	}

	async open( title ) {
		await super.openTitle( title, { action: 'history' } );
	}
}

export default new EditHistoryPage();
