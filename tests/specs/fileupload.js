import BlankPage from 'wdio-mediawiki/BlankPage.js';
import LoginPage from 'wdio-mediawiki/LoginPage.js';
import { createApiClient } from 'wdio-mediawiki/Api.js';
import { getTestString } from 'wdio-mediawiki/Util.js';
import PageViewPage from '../pageobjects/pageview.page.js';
import UploadPage from '../pageobjects/upload.page.js';
import { createTextFile, createUniquePng } from '../fixtures/generatedfiles.js';

describe( 'File upload', () => {
	let apiClient, fileName, summary;

	function uniqueFileName( extension ) {
		return `${ getTestString( 'Upload-' ).replace( /\./g, '-' ) }.${ extension }`;
	}

	async function fileInfo( name ) {
		const response = await apiClient.request( {
			action: 'query',
			titles: `File:${ name }`,
			prop: 'imageinfo',
			iiprop: 'url|size|mime',
			iilimit: 'max',
			formatversion: 2
		} );
		return response.query.pages[ 0 ];
	}

	async function imageUrlPath( name ) {
		return new URL( ( await fileInfo( name ) ).imageinfo[ 0 ].url ).pathname;
	}

	before( async () => {
		apiClient = await createApiClient();
		await LoginPage.loginAdmin();
	} );

	beforeEach( async () => {
		await BlankPage.open();
		fileName = uniqueFileName( 'png' );
		summary = getTestString( 'upload-summary-' );
	} );

	it( 'should upload an image through Special:Upload', async () => {
		await UploadPage.upload( await createUniquePng( fileName ), fileName, summary );

		await expect( UploadPage.heading ).toHaveText( `File:${ fileName }` );
		const info = await fileInfo( fileName );
		expect( info.missing ).toBeUndefined();
		expect( info.imageinfo[ 0 ].mime ).toBe( 'image/png' );
		expect( info.imageinfo[ 0 ].width ).toBe( 2 );
	} );

	it( 'should show the uploaded image on its file description page', async () => {
		await UploadPage.upload( await createUniquePng( fileName ), fileName, summary );
		const imagePath = await imageUrlPath( fileName );

		await UploadPage.openFilePage( fileName );

		await expect( UploadPage.heading ).toHaveText( `File:${ fileName }` );
		await expect( UploadPage.fileImage ).toBeDisplayed();
		await expect( UploadPage.fileImage ).toHaveAttribute( 'src', expect.stringContaining( imagePath ) );
		await expect( UploadPage.fileHistoryRows ).toBeElementsArrayOfSize( 1 );
		await expect( PageViewPage.displayedContent )
			.toHaveText( expect.stringContaining( summary ) );
	} );

	it( 'should render an embedded file as an image on a page', async () => {
		const pageName = getTestString( 'UploadEmbed-' );
		await UploadPage.upload( await createUniquePng( fileName ), fileName, summary );
		const imagePath = await imageUrlPath( fileName );
		await apiClient.edit( pageName, `[[File:${ fileName }|alt=${ summary }]]`, 'embed file' );

		await PageViewPage.open( pageName );

		await expect( UploadPage.embeddedImage ).toBeDisplayed();
		await expect( UploadPage.embeddedImage ).toHaveAttribute( 'alt', summary );
		await expect( UploadPage.embeddedImage ).toHaveAttribute( 'src', expect.stringContaining( imagePath ) );
	} );

	it( 'should list a re-uploaded version in the file history', async () => {
		const newSummary = getTestString( 'reupload-summary-' );
		await UploadPage.upload( await createUniquePng( fileName ), fileName, summary );

		const newVersionPath = await createUniquePng( fileName );
		await UploadPage.uploadNewVersion( newVersionPath, fileName, newSummary );

		await expect( UploadPage.heading ).toHaveText( `File:${ fileName }` );
		await expect( UploadPage.fileHistoryRows ).toBeElementsArrayOfSize( 2 );
		const rows = await UploadPage.fileHistoryRows;
		await expect( rows[ 0 ] ).toHaveText( expect.stringContaining( 'current' ) );
		await expect( UploadPage.fileHistoryComment( rows[ 0 ] ) ).toHaveText( newSummary );
		await expect( rows[ 1 ] ).toHaveText( expect.stringContaining( 'revert' ) );
		expect( ( await fileInfo( fileName ) ).imageinfo ).toHaveLength( 2 );
	} );

	it( 'should reject a disallowed file type', async () => {
		const textFileName = uniqueFileName( 'txt' );
		const disguisedFileName = uniqueFileName( 'png' );

		await UploadPage.open();
		await UploadPage.selectFile( createTextFile( textFileName, summary ) );
		await expect( UploadPage.permittedTypes ).toHaveElementClass( 'error' );
		await expect( UploadPage.fileInput ).toHaveValue( '' );
		await expect( UploadPage.destinationName ).toHaveValue( '' );

		const disguisedPath = createTextFile( disguisedFileName, summary );
		await UploadPage.fillAndSubmit( disguisedPath, disguisedFileName, summary );
		await expect( UploadPage.heading ).toHaveText( 'Upload file' );
		await expect( UploadPage.errorMessage )
			.toHaveText( expect.stringContaining( 'does not match the detected MIME type of the file' ) );
		expect( ( await fileInfo( textFileName ) ).missing ).toBe( true );
		expect( ( await fileInfo( disguisedFileName ) ).missing ).toBe( true );
	} );
} );
