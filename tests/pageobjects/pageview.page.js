import Page from 'wdio-mediawiki/Page.js';

class PageViewPage extends Page {
	get heading() {
		return $( '#firstHeading' );
	}

	get displayedContent() {
		return $( '#mw-content-text .mw-parser-output' );
	}

	get redirectedFrom() {
		return $( '#contentSub .mw-redirectedfrom' );
	}

	get missingPageNotice() {
		return $( '.noarticletext' );
	}

	async open( title, query = {} ) {
		return super.openTitle( title, query );
	}
}

export default new PageViewPage();
