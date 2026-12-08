import { createApiClient } from 'wdio-mediawiki/Api.js';
import { getTestString } from 'wdio-mediawiki/Util.js';
import SpecialPagesPage from '../pageobjects/specialpages.page.js';

describe( 'Special pages', () => {
	let apiClient, title;

	before( async () => {
		apiClient = await createApiClient();
	} );

	beforeEach( async () => {
		await browser.deleteAllCookies();
		title = getTestString( 'SpecialPages-' );
	} );

	it( 'should filter Special:RecentChanges by namespace', async () => {
		const projectTitle = `Project:${ title }`;
		await apiClient.edit( title, getTestString(), 'main namespace change' );
		await apiClient.edit( projectTitle, getTestString(), 'project namespace change' );

		await SpecialPagesPage.openRecentChanges( 0 );
		await expect( SpecialPagesPage.changesListTitle( title ) ).toExist();
		await expect( SpecialPagesPage.changesListTitle( projectTitle ) ).not.toExist();

		await SpecialPagesPage.openRecentChanges( 4 );
		await expect( SpecialPagesPage.changesListTitle( projectTitle ) ).toExist();
		await expect( SpecialPagesPage.changesListTitle( title ) ).not.toExist();
	} );

	it( 'should list a newly created page in Special:NewPages', async () => {
		await apiClient.edit( title, getTestString(), 'new page' );

		await SpecialPagesPage.openNewPages();

		await expect( SpecialPagesPage.newPagesTitle( title ) ).toExist();
	} );

	it( 'should land on an existing article from Special:RandomPage', async () => {
		await apiClient.edit( title, getTestString(), 'ensure an article exists' );

		await SpecialPagesPage.openRandomPage();

		const info = await SpecialPagesPage.getPageInfo();
		expect( info.canonicalSpecial ).toBe( false );
		expect( info.namespace ).toBe( 0 );
		expect( info.articleId ).toBeGreaterThan( 0 );
	} );

	it( 'should list a created page in Special:AllPages', async () => {
		await apiClient.edit( title, getTestString(), 'page for all pages' );

		await SpecialPagesPage.openAllPages( title );

		await expect( SpecialPagesPage.allPagesTitle( title ) ).toExist();
	} );

	it( 'should count a new edit in Special:Statistics', async () => {
		await SpecialPagesPage.openStatistics();
		const editsBefore = await SpecialPagesPage.getCount( SpecialPagesPage.editCount );
		const pagesShown = await SpecialPagesPage.getCount( SpecialPagesPage.pageCount );
		expect( pagesShown ).toBeGreaterThan( 0 );

		await apiClient.edit( title, getTestString(), 'statistics edit' );

		await browser.waitUntil( async () => {
			await SpecialPagesPage.openStatistics();
			return await SpecialPagesPage.getCount( SpecialPagesPage.editCount ) > editsBefore;
		}, { timeout: 15000, timeoutMsg: 'Edit count in Special:Statistics did not increase' } );
		const shownEdits = await SpecialPagesPage.getCount( SpecialPagesPage.editCount );
		const stats = await apiClient.request( { action: 'query', meta: 'siteinfo', siprop: 'statistics', formatversion: 2 } );
		expect( shownEdits ).toBeLessThanOrEqual( stats.query.statistics.edits );
	} );
} );
