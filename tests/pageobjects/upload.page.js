import Page from 'wdio-mediawiki/Page.js';
import { waitForModuleState } from 'wdio-mediawiki/Util.js';

class UploadPage extends Page {
	get fileInput() {
		return $( '#wpUploadFile' );
	}

	get destinationName() {
		return $( '#wpDestFile' );
	}

	get description() {
		return $( '#wpUploadDescription' );
	}

	get watchThis() {
		return $( '#wpWatchthis' );
	}

	get submit() {
		return $( 'input[name="wpUpload"]' );
	}

	get heading() {
		return $( '#firstHeading' );
	}

	get errorMessage() {
		return $( '#mw-content-text .cdx-message--error' );
	}

	get permittedTypes() {
		return $( '#mw-upload-permitted' );
	}

	get fileImage() {
		return $( '#file img' );
	}

	get fileHistoryRows() {
		return $$( '#mw-imagepage-section-filehistory table.filehistory tr:has(td)' );
	}

	fileHistoryComment( row ) {
		return row.$( 'td[dir="ltr"]' );
	}

	get embeddedImage() {
		return $( '#mw-content-text .mw-parser-output img' );
	}

	async submitAndWaitForNextPage() {
		await browser.execute( () => {
			document.body.dataset.uploadSubmitted = 'true';
		} );
		await this.submit.click();
		await browser.waitUntil( async () => browser.execute(
			() => !document.body.dataset.uploadSubmitted && document.readyState === 'complete'
		), { timeoutMsg: 'upload form submission never finished loading' } );
	}

	async open( query = {} ) {
		await super.openTitle( 'Special:Upload', query );
		await waitForModuleState( 'mediawiki.special.upload' );
	}

	async openFilePage( fileName ) {
		return super.openTitle( `File:${ fileName }` );
	}

	async setFile( localPath ) {
		const remotePath = await browser.uploadFile( localPath );
		await this.fileInput.setValue( remotePath );
	}

	async selectFile( localPath ) {
		await this.setFile( localPath );
	}

	async fillAndSubmit( localPath, fileName, summary ) {
		await this.setFile( localPath );
		if ( fileName ) {
			await this.destinationName.setValue( fileName );
		}
		await this.description.setValue( summary );
		if ( await this.watchThis.isSelected() ) {
			await this.watchThis.click();
		}
		await this.submitAndWaitForNextPage();
	}

	async upload( localPath, fileName, summary ) {
		await this.open();
		await this.fillAndSubmit( localPath, fileName, summary );
	}

	async uploadNewVersion( localPath, fileName, summary ) {
		await this.open( { wpDestFile: fileName, wpForReUpload: 1 } );
		await this.fillAndSubmit( localPath, null, summary );
	}
}

export default new UploadPage();
