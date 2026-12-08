import BlankPage from 'wdio-mediawiki/BlankPage.js';
import { createApiClient } from 'wdio-mediawiki/Api.js';
import { getTestString, isTargetNotWikitext } from 'wdio-mediawiki/Util.js';
import SearchPage from '../pageobjects/search.page.js';

describe( 'Search', () => {
	let name, word, apiClient;

	function getTestWord( prefix ) {
		return prefix + getTestString().replace( /\D/g, '' );
	}

	async function waitForSearchIndex( term, title, namespaceId = 0 ) {
		await browser.waitUntil( async () => {
			const response = await apiClient.request( {
				action: 'query',
				list: 'search',
				srsearch: term,
				srwhat: 'text',
				srnamespace: namespaceId
			} );
			return response.query.search.some( ( result ) => result.title === title );
		}, { timeout: 20000, interval: 500, timeoutMsg: `"${ title }" was not indexed for "${ term }"` } );
	}

	before( async () => {
		apiClient = await createApiClient();
	} );

	beforeEach( async function () {
		name = getTestString( 'Search-' );
		word = getTestWord( 'searchword' );

		await BlankPage.open();
		if ( await isTargetNotWikitext( name ) ) {
			this.skip();
		}
	} );

	it( 'should go straight to the page when the exact title is searched from the header', async () => {
		await apiClient.edit( name, getTestString( 'content-' ), 'create for search' );

		await SearchPage.goFromHeaderSearch( name );

		await expect( SearchPage.heading ).toHaveText( name );
		await expect( browser ).not.toHaveUrl( expect.stringContaining( 'Special:Search' ) );
	} );

	it( 'should find a page by a unique word in its text', async () => {
		await apiClient.edit( name, `Body text with ${ word } inside`, 'create for search' );
		await waitForSearchIndex( word, name );

		await SearchPage.search( word );

		await expect( SearchPage.resultLink( name ) ).toBeDisplayed();
		await expect( SearchPage.noResultsMessage ).not.toExist();
	} );

	it( 'should say there are no results for a nonsense term', async () => {
		await SearchPage.search( getTestWord( 'zzqqxxnonsense' ) );

		await expect( SearchPage.noResultsMessage ).toHaveText( 'There were no results matching the query.' );
	} );

	it( 'should suggest the page title while typing in the header search', async () => {
		await apiClient.edit( name, getTestString( 'content-' ), 'create for suggestions' );

		await SearchPage.typeInHeaderSearch( name.slice( 0, -5 ) );

		await expect( SearchPage.firstHeaderSuggestionTitle ).toHaveText( name );
		await expect( SearchPage.headerSuggestionTitles ).toBeElementsArrayOfSize( 1 );
	} );

	it( 'should restrict results to the selected namespace', async () => {
		const helpName = `Help:${ name }`;
		await apiClient.edit( name, `Main namespace text ${ word }`, 'create for namespace search' );
		await apiClient.edit( helpName, `Help namespace text ${ word }`, 'create for namespace search' );
		await waitForSearchIndex( word, name, 0 );
		await waitForSearchIndex( word, helpName, 12 );

		await SearchPage.search( word );

		await expect( SearchPage.resultLink( name ) ).toBeDisplayed();
		await expect( SearchPage.resultLink( helpName ) ).not.toExist();

		await SearchPage.searchInNamespace( word, 12 );

		await expect( SearchPage.resultLink( helpName ) ).toBeDisplayed();
		await expect( SearchPage.resultLink( name ) ).not.toExist();
	} );

	it( 'should highlight the matched word in the result snippet', async () => {
		await apiClient.edit( name, `Snippet before ${ word } and after`, 'create for snippet' );
		await waitForSearchIndex( word, name );

		await SearchPage.search( word );

		await expect( SearchPage.resultHighlight( name ) ).toHaveText( word );
	} );
} );
