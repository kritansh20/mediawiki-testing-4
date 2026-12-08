import Page from 'wdio-mediawiki/Page.js';
import { waitForModuleState } from 'wdio-mediawiki/Util.js';

class SearchPage extends Page {
	get heading() {
		return $( '#firstHeading' );
	}

	get headerSearchInput() {
		return $( '#p-search input[name="search"]' );
	}

	get headerSuggestionTitles() {
		return $$( '#p-search .cdx-typeahead-search__menu li.cdx-menu-item[title] .cdx-menu-item__text__label' );
	}

	get firstHeaderSuggestionTitle() {
		return $( '#p-search .cdx-typeahead-search__menu li.cdx-menu-item[title] .cdx-menu-item__text__label' );
	}

	get searchInput() {
		return $( '#searchText input' );
	}

	get searchButton() {
		return $( '#mw-search-top-table button[type="submit"]' );
	}

	get noResultsMessage() {
		return $( '.mw-search-nonefound' );
	}

	resultLink( title ) {
		return $( `.mw-search-results .mw-search-result-heading a[title="${ title }"]` );
	}

	resultHighlight( title ) {
		return $( `.mw-search-result:has(a[title="${ title }"]) .searchresult .searchmatch-term` );
	}

	get selectNoNamespaces() {
		return $( '#mw-search-togglenone' );
	}

	namespaceCheckbox( namespaceId ) {
		return $( `#mw-search-ns${ namespaceId }` );
	}

	async open( query = {} ) {
		await super.openTitle( 'Special:Search', query );
	}

	async search( term ) {
		await this.open();
		await this.searchInput.setValue( term );
		await this.searchButton.click();
	}

	async searchInNamespace( term, namespaceId ) {
		await this.open( { search: term, fulltext: 1, profile: 'advanced' } );
		await waitForModuleState( 'mediawiki.special.search' );
		await this.selectNoNamespaces.click();
		await browser.waitUntil( async () => !( await this.namespaceCheckbox( 0 ).isSelected() ) );
		await this.namespaceCheckbox( namespaceId ).click();
		await this.searchButton.click();
	}

	async typeInHeaderSearch( text ) {
		await super.openTitle( 'Special:BlankPage' );
		await this.headerSearchInput.click();
		await waitForModuleState( 'skins.vector.search' );
		await this.headerSearchInput.setValue( text );
	}

	async goFromHeaderSearch( title ) {
		await this.typeInHeaderSearch( title );
		await browser.keys( 'Enter' );
	}
}

export default new SearchPage();
