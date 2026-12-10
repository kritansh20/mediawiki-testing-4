import BlankPage from 'wdio-mediawiki/BlankPage.js';
import { createApiClient } from 'wdio-mediawiki/Api.js';
import { getTestString } from 'wdio-mediawiki/Util.js';
import CategoryPagePage from '../pageobjects/categorypage.page.js';
import PageViewPage from '../pageobjects/pageview.page.js';

describe( 'Categories and templates', () => {
	let apiClient, name;

	async function waitForCategoryMember( category, title ) {
		await browser.waitUntil( async () => {
			const response = await apiClient.request( {
				action: 'query',
				list: 'categorymembers',
				cmtitle: `Category:${ category }`,
				formatversion: 2
			} );
			return response.query.categorymembers.some( ( member ) => member.title === title );
		}, { timeoutMsg: `${ title } was never recorded in Category:${ category }` } );
	}

	before( async () => {
		apiClient = await createApiClient();
	} );

	beforeEach( async () => {
		await BlankPage.open();
		name = getTestString( 'CatTpl-' );
	} );

	it( 'should show an added category in the page footer', async () => {
		const category = getTestString( 'CatTplCategory-' );
		await apiClient.edit( `Category:${ category }`, 'category description', 'create category' );
		await apiClient.edit( name, `body [[Category:${ category }]]`, 'categorize page' );

		await PageViewPage.open( name );

		await expect( CategoryPagePage.footerCategory( category ) ).toBeDisplayed();
		await expect( CategoryPagePage.footerCategory( category ) ).not.toHaveElementClass( 'new' );
		await expect( CategoryPagePage.footerCategory( category ) )
			.toHaveAttribute( 'title', `Category:${ category }` );
	} );

	it( 'should list a categorized page on the category page', async () => {
		const category = getTestString( 'CatTplCategory-' );
		await apiClient.edit( `Category:${ category }`, 'category description', 'create category' );
		await apiClient.edit( name, `body [[Category:${ category }]]`, 'categorize page' );
		await waitForCategoryMember( category, name );

		await CategoryPagePage.open( category );

		await expect( CategoryPagePage.heading ).toHaveText( `Category:${ category }` );
		await expect( CategoryPagePage.pagesSection )
			.toHaveText( expect.stringContaining( `Pages in category "${ category }"` ) );
		await expect( CategoryPagePage.listedPage( name ) ).toBeDisplayed();
	} );

	it( 'should show a missing category as a red link and an empty category page', async () => {
		const category = getTestString( 'CatTplMissing-' );
		await apiClient.edit( name, `body [[Category:${ category }]]`, 'categorize into missing category' );

		await PageViewPage.open( name );
		await expect( CategoryPagePage.footerCategory( category ) ).toHaveElementClass( 'new' );

		const unusedCategory = getTestString( 'CatTplUnused-' );
		await CategoryPagePage.open( unusedCategory );
		await expect( CategoryPagePage.missingPageNotice ).toBeDisplayed();
		await expect( CategoryPagePage.generatedListing )
			.toHaveText( 'This category currently contains no pages or media.' );
		await expect( CategoryPagePage.pagesSection ).not.toExist();
	} );

	it( 'should render transcluded template content', async () => {
		const template = getTestString( 'CatTplTemplate-' );
		const templateContent = getTestString( 'template-content-' );
		await apiClient.edit( `Template:${ template }`, templateContent, 'create template' );
		await apiClient.edit( name, `before {{${ template }}} after`, 'transclude template' );

		await PageViewPage.open( name );

		await expect( PageViewPage.displayedContent ).toHaveText( `before ${ templateContent } after` );
	} );

	it( 'should update a transcluding page when the template is edited', async () => {
		const template = getTestString( 'CatTplTemplate-' );
		const oldContent = getTestString( 'old-template-content-' );
		const newContent = getTestString( 'new-template-content-' );
		await apiClient.edit( `Template:${ template }`, oldContent, 'create template' );
		await apiClient.edit( name, `{{${ template }}}`, 'transclude template' );
		await PageViewPage.open( name );
		await expect( PageViewPage.displayedContent ).toHaveText( oldContent );

		await apiClient.edit( `Template:${ template }`, newContent, 'edit template' );
		await browser.waitUntil( async () => {
			await apiClient.request( {
				action: 'purge',
				titles: name,
				forcelinkupdate: 1,
				forcerecursivelinkupdate: 1
			} );
			const response = await apiClient.request( {
				action: 'parse',
				page: name,
				prop: 'text',
				formatversion: 2
			} );
			return response.parse.text.includes( newContent );
		}, { timeoutMsg: `${ name } never rendered the edited template content` } );

		await PageViewPage.open( name );
		await expect( PageViewPage.displayedContent ).toHaveText( newContent );
	} );

	it( 'should render template parameters and defaults', async () => {
		const template = getTestString( 'CatTplTemplate-' );
		await apiClient.edit(
			`Template:${ template }`,
			'[{{{1}}}|{{{greeting|Hello}}}|{{{missing|fallback}}}]',
			'create parameterized template'
		);
		await apiClient.edit( name, `{{${ template }|first value|greeting=Bonjour}}`, 'use template parameters' );

		await PageViewPage.open( name );

		await expect( PageViewPage.displayedContent ).toHaveText( '[first value|Bonjour|fallback]' );
	} );
} );
