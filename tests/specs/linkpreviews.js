import LoginPage from 'wdio-mediawiki/LoginPage.js';
import { createApiClient } from 'wdio-mediawiki/Api.js';
import { getTestString } from 'wdio-mediawiki/Util.js';
import LinkPreviewPage from '../pageobjects/linkpreview.page.js';

describe( 'Link previews', () => {
	let sourceTitle, targetTitle, redirectTitle, missingTitle, targetExtract;

	before( async () => {
		const apiClient = await createApiClient();
		sourceTitle = getTestString( 'PreviewSource-' );
		targetTitle = getTestString( 'PreviewTarget-' );
		redirectTitle = getTestString( 'PreviewRedirect-' );
		missingTitle = getTestString( 'PreviewMissing-' );
		targetExtract = `Preview extract ${ getTestString() } for the target page.`;

		await apiClient.edit( targetTitle, `${ targetExtract }\n\n==Section==\nMore text.`, 'create preview target' );
		await apiClient.edit( redirectTitle, `#REDIRECT [[${ targetTitle }]]`, 'create preview redirect' );
		await apiClient.edit(
			sourceTitle,
			`Lead.\n\n* [[${ targetTitle }]]\n* [[${ redirectTitle }]]\n* [[${ missingTitle }]]`,
			'create preview source'
		);
	} );

	beforeEach( async () => {
		await browser.deleteAllCookies();
		await LinkPreviewPage.open( sourceTitle );
	} );

	it( 'should show a page preview with the target extract when hovering a link', async () => {
		await LinkPreviewPage.dwell( targetTitle );

		await expect( LinkPreviewPage.pagePreview ).toBeDisplayed();
		await expect( LinkPreviewPage.previewExtract )
			.toHaveText( expect.stringContaining( targetExtract ) );
	} );

	it( 'should preview the redirect target when hovering a redirect link', async () => {
		await LinkPreviewPage.dwell( redirectTitle );

		await expect( LinkPreviewPage.pagePreview ).toBeDisplayed();
		await expect( LinkPreviewPage.previewExtract )
			.toHaveText( expect.stringContaining( targetExtract ) );
	} );

	it( 'should not show a page preview for a red link', async () => {
		const redLinkTitle = `${ missingTitle } (page does not exist)`;
		await expect( LinkPreviewPage.link( redLinkTitle ) ).toHaveElementClass( 'new' );

		await LinkPreviewPage.dwellWithoutPreview( redLinkTitle );
		await expect( LinkPreviewPage.anyPreview ).not.toBeDisplayed();

		await LinkPreviewPage.abandon();
		await LinkPreviewPage.dwell( targetTitle );
		await expect( LinkPreviewPage.pagePreview ).toBeDisplayed();
	} );

	it( 'should hide the page preview after moving away from the link', async () => {
		await LinkPreviewPage.dwell( targetTitle );
		await expect( LinkPreviewPage.pagePreview ).toBeDisplayed();

		await LinkPreviewPage.abandon();

		await LinkPreviewPage.pagePreview.waitForDisplayed( { reverse: true } );
		await expect( LinkPreviewPage.pagePreview ).not.toBeDisplayed();
	} );

	it( 'should open the target page when clicking the page preview', async () => {
		await LinkPreviewPage.dwell( targetTitle );
		await expect( LinkPreviewPage.previewExtract ).toBeDisplayed();

		await LinkPreviewPage.previewExtract.click();

		await expect( LinkPreviewPage.heading ).toHaveText( targetTitle );
	} );

	it( 'should not show previews after a user disables them in preferences', async () => {
		const apiClient = await createApiClient();
		const username = getTestString( 'PreviewUser-' );
		const password = getTestString();
		await apiClient.createAccount( username, password );
		await LoginPage.login( username, password );
		await LinkPreviewPage.open( sourceTitle );
		await LinkPreviewPage.dwell( targetTitle );
		await expect( LinkPreviewPage.pagePreview ).toBeDisplayed();

		await LinkPreviewPage.disablePreviewsInPreferences();
		await LinkPreviewPage.open( sourceTitle );

		await LinkPreviewPage.dwellWithoutPreview( targetTitle );
		await expect( LinkPreviewPage.anyPreview ).not.toBeDisplayed();
	} );
} );
