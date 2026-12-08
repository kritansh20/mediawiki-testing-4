import Page from 'wdio-mediawiki/Page.js';

class DonationBannerPage extends Page {
	get addBannerButton() {
		return $( '#mw-input-wpaddNewBanner' );
	}

	get newBannerName() {
		return $( 'form[name="addBannerDialog"] #mw-input-wpnewBannerName' );
	}

	get createBannerButton() {
		return $( '.ui-dialog-buttonset' ).$( 'button=Create' );
	}

	get bannerBody() {
		return $( '#mw-input-wpbanner-body' );
	}

	get displayToAnonymous() {
		return $( '#mw-input-wpdisplay-to-anonymous' );
	}

	get saveBannerButton() {
		return $( '#mw-input-wpsave-button' );
	}

	get campaignName() {
		return $( 'input[name="noticeName"]' );
	}

	get projectOption() {
		return $( '#projects + .ui-multiselect .available li[title="wikipedia"] a.action' );
	}

	get languageSearch() {
		return $( '#project_languages + .ui-multiselect .available input.search' );
	}

	get englishOption() {
		return $( '#project_languages + .ui-multiselect .available li[title="en - English"] a.action' );
	}

	get geotargeted() {
		return $( '#geotargeted' );
	}

	get addCampaignSubmit() {
		return $( 'input[name="subaction"][value="addCampaign"] ~ .cn-buttons input[type="submit"]' );
	}

	get enabled() {
		return $( '#enabled' );
	}

	get archive() {
		return $( '#archive' );
	}

	get priority() {
		return $( 'select[name="priority"]' );
	}

	get campaignSubmit() {
		return $( '#noticeDetailSubmit' );
	}

	get assignedBanners() {
		return $( '#centralnotice-assigned-banners' );
	}

	get bannerContainer() {
		return $( '#centralNotice' );
	}

	get seededBanner() {
		return $( '#centralnotice_testbanner' );
	}

	countryOption( country ) {
		return $( `#${ country }_anchor` );
	}

	availableBanner( bannerName ) {
		return $( `input[name="addTemplates[]"][value="${ bannerName }"]` );
	}

	banner( bannerName ) {
		return $( `#selenium-banner-${ bannerName }` );
	}

	closeButton( bannerName ) {
		return $( `#selenium-banner-${ bannerName } .selenium-banner-close` );
	}

	async createBanner( bannerName, text ) {
		await super.openTitle( 'Special:CentralNoticeBanners' );
		await this.addBannerButton.click();
		await this.newBannerName.waitForDisplayed();
		await this.newBannerName.setValue( bannerName );
		await this.createBannerButton.click();
		await this.bannerBody.waitForDisplayed();
		await this.bannerBody.setValue(
			`<div id="selenium-banner-${ bannerName }">${ text } ` +
			'<a href="#" class="selenium-banner-close" onclick="mw.centralNotice.hideBanner();return false;">Close</a></div>'
		);
		await this.displayToAnonymous.click();
		await this.submitAndWaitForReload( this.saveBannerButton );
	}

	async createCampaign( campaign, country ) {
		await super.openTitle( 'Special:CentralNotice' );
		await this.campaignName.setValue( campaign );
		await this.projectOption.click();
		await this.languageSearch.setValue( 'en - English' );
		await this.englishOption.click();
		await this.geotargeted.click();
		await this.countryOption( country ).waitForDisplayed();
		await this.countryOption( country ).click();
		await this.submitAndWaitForReload( this.addCampaignSubmit );
	}

	async openCampaign( campaign, bannerName = '' ) {
		await super.openTitle( 'Special:CentralNotice', {
			subaction: 'noticeDetail',
			notice: campaign,
			tplsearchkey: bannerName
		} );
	}

	async enableCampaignWithBanner( campaign, bannerName ) {
		await this.openCampaign( campaign, bannerName );
		await this.availableBanner( bannerName ).click();
		await this.priority.selectByAttribute( 'value', '3' );
		if ( !await this.enabled.isSelected() ) {
			await this.enabled.click();
		}
		await this.submitAndWaitForReload( this.campaignSubmit );
	}

	async disableCampaign( campaign ) {
		await this.openCampaign( campaign );
		if ( await this.enabled.isSelected() ) {
			await this.enabled.click();
		}
		await this.submitAndWaitForReload( this.campaignSubmit );
	}

	async archiveCampaign( campaign, bannerName ) {
		await this.openCampaign( campaign, bannerName );
		if ( await this.enabled.isSelected() ) {
			await this.enabled.click();
		}
		await this.archive.click();
		await this.submitAndWaitForReload( this.campaignSubmit );
	}

	async submitAndWaitForReload( button ) {
		const documentOrigin = await browser.execute( () => performance.timeOrigin );
		await button.click();
		await browser.waitUntil(
			async () => await browser.execute(
				( previous ) => performance.timeOrigin !== previous &&
					document.readyState === 'complete',
				documentOrigin
			),
			{ timeout: 15000, timeoutMsg: 'Form submission did not load a new page' }
		);
	}

	async openMainPage( country ) {
		await super.openTitle( 'Main_Page', { country } );
	}

	async getCampaignStatuses() {
		return browser.execute( () => {
			const cn = typeof mw !== 'undefined' && mw.centralNotice;
			return cn && cn.getDataProperty ? cn.getDataProperty( 'campaignStatuses' ) || [] : [];
		} );
	}

	async waitForCampaignsProcessed() {
		await browser.waitUntil(
			async () => ( await this.getCampaignStatuses() ).length > 0,
			{ timeout: 15000, timeoutMsg: 'CentralNotice did not process any campaign' }
		);
		return this.getCampaignStatuses();
	}

	async getHideCookie( campaign ) {
		const cookies = await browser.getCookies( [ `centralnotice_hide_${ campaign }` ] );
		return cookies.length ? JSON.parse( decodeURIComponent( cookies[ 0 ].value ) ) : null;
	}
}

export default new DonationBannerPage();
