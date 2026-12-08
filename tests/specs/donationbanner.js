import LoginPage from 'wdio-mediawiki/LoginPage.js';
import { getTestString } from 'wdio-mediawiki/Util.js';
import DonationBannerPage from '../pageobjects/donationbanner.page.js';

describe( 'Donation banners', () => {
	const country = 'AQ';
	let bannerName, campaign, bannerText;

	before( async () => {
		const suffix = getTestString().replace( /\D/g, '' );
		bannerName = `SeleniumDonationBanner_${ suffix }`;
		campaign = `SeleniumDonationCampaign_${ suffix }`;
		bannerText = getTestString( 'Please donate ' );
		await LoginPage.loginAdmin();
		await DonationBannerPage.createBanner( bannerName, bannerText );
		await DonationBannerPage.createCampaign( campaign, country );
		await DonationBannerPage.enableCampaignWithBanner( campaign, bannerName );
		await expect( DonationBannerPage.assignedBanners )
			.toHaveAttribute( 'data-assigned-banners', expect.stringContaining( bannerName ) );
		await expect( DonationBannerPage.enabled ).toBeSelected();
	} );

	beforeEach( async () => {
		await browser.reloadSession();
	} );

	after( async () => {
		await browser.reloadSession();
		await LoginPage.loginAdmin();
		await DonationBannerPage.archiveCampaign( campaign, bannerName );
	} );

	it( 'should show the campaign banner to an anonymous visitor on the Main Page', async () => {
		await DonationBannerPage.openMainPage( country );

		await expect( DonationBannerPage.banner( bannerName ) ).toBeDisplayed();
		await expect( DonationBannerPage.banner( bannerName ) )
			.toHaveText( expect.stringContaining( bannerText ) );
		expect( await DonationBannerPage.getCampaignStatuses() )
			.toContainEqual( expect.objectContaining( { campaign } ) );
	} );

	it( 'should hide the banner when its close button is clicked', async () => {
		await DonationBannerPage.openMainPage( country );
		await DonationBannerPage.closeButton( bannerName ).waitForClickable();

		await DonationBannerPage.closeButton( bannerName ).click();

		await expect( DonationBannerPage.bannerContainer ).not.toBeDisplayed();
		expect( await DonationBannerPage.getHideCookie( campaign ) ).toEqual( expect.objectContaining( { reason: 'close' } ) );
	} );

	it( 'should keep the banner hidden after a reload', async () => {
		await DonationBannerPage.openMainPage( country );
		await DonationBannerPage.closeButton( bannerName ).waitForClickable();
		await DonationBannerPage.closeButton( bannerName ).click();

		await DonationBannerPage.openMainPage( country );
		const statuses = await DonationBannerPage.waitForCampaignsProcessed();

		expect( statuses ).toContainEqual( { campaign, statusCode: '2.1', bannersCount: 1 } );
		await expect( DonationBannerPage.banner( bannerName ) ).not.toExist();
	} );

	it( 'should show no banner from a campaign once it is disabled', async () => {
		await LoginPage.loginAdmin();
		await DonationBannerPage.disableCampaign( campaign );
		await expect( DonationBannerPage.enabled ).not.toBeSelected();
		await browser.reloadSession();

		await DonationBannerPage.openMainPage( country );
		await DonationBannerPage.seededBanner.waitForExist();
		const statuses = await DonationBannerPage.waitForCampaignsProcessed();

		expect( statuses.map( ( status ) => status.campaign ) ).not.toContain( campaign );
		await expect( DonationBannerPage.banner( bannerName ) ).not.toExist();
	} );
} );
