import Page from 'wdio-mediawiki/Page.js';

class MovePage extends Page {
	get newTitle() {
		return $( 'input[name="wpNewTitleMain"]' );
	}

	get reason() {
		return $( 'input[name="wpReason"]' );
	}

	get leaveRedirect() {
		return $( 'input[name="wpLeaveRedirect"]' );
	}

	get moveTalk() {
		return $( 'input[name="wpMovetalk"]' );
	}

	get submit() {
		return $( 'button[name="wpMove"]' );
	}

	get heading() {
		return $( '#firstHeading' );
	}

	get resultMessage() {
		return $( '#mw-content-text' );
	}

	async open( title ) {
		return super.openTitle( `Special:MovePage/${ title }` );
	}

	async move( title, newTitle, reason, { leaveRedirect = true } = {} ) {
		await this.open( title );
		await this.newTitle.waitForDisplayed();
		await this.newTitle.setValue( newTitle );
		await this.reason.setValue( reason );
		if ( await this.leaveRedirect.isSelected() !== leaveRedirect ) {
			await this.leaveRedirect.click();
		}
		await this.submit.click();
	}
}

export default new MovePage();
