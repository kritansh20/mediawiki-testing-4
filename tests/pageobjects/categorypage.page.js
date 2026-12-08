import Page from 'wdio-mediawiki/Page.js';

class CategoryPagePage extends Page {
	get heading() {
		return $( '#firstHeading' );
	}

	get footerCategories() {
		return $( '#mw-normal-catlinks' );
	}

	get pagesSection() {
		return $( '#mw-pages' );
	}

	get missingPageNotice() {
		return $( '.noarticletext' );
	}

	get generatedListing() {
		return $( '.mw-category-generated' );
	}

	footerCategory( category ) {
		return this.footerCategories.$( `a=${ category }` );
	}

	listedPage( title ) {
		return $( `#mw-pages .mw-category a[title="${ title }"]` );
	}

	async open( category ) {
		return super.openTitle( `Category:${ category }` );
	}
}

export default new CategoryPagePage();
