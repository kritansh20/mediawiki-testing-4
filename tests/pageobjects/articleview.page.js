import Page from 'wdio-mediawiki/Page.js';

class ArticleViewPage extends Page {
	get heading() {
		return $( '#firstHeading' );
	}

	get content() {
		return $( '#mw-content-text .mw-parser-output' );
	}

	get boldText() {
		return this.content.$( 'b' );
	}

	get redirectedFrom() {
		return $( '.mw-redirectedfrom' );
	}

	get redirectTarget() {
		return $( '#mw-content-text .redirectMsg .redirectText a' );
	}

	link( title ) {
		return this.content.$( `a[title="${ title }"]` );
	}

	redLink( title ) {
		return this.content.$( `a.new[title="${ title } (page does not exist)"]` );
	}

	sectionHeading( id ) {
		return this.content.$( `.mw-heading h2[id="${ id }"]` );
	}

	async open( title, query = {} ) {
		await super.openTitle( title, query );
	}
}

export default new ArticleViewPage();
