import Page from 'wdio-mediawiki/Page.js';

class WhatLinksHerePage extends Page {
	get heading() {
		return $( '#firstHeading' );
	}

	linkingPage( title ) {
		return $( `#mw-whatlinkshere-list > li a[title="${ title }"]` );
	}

	async open( title ) {
		return super.openTitle( `Special:WhatLinksHere/${ title }` );
	}
}

export default new WhatLinksHerePage();
