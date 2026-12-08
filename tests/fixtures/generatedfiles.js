import fs from 'fs';
import os from 'os';
import path from 'path';

function writeTempFile( fileName, contents ) {
	const dir = fs.mkdtempSync( path.join( os.tmpdir(), 'wdio-upload-' ) );
	const filePath = path.join( dir, fileName );
	fs.writeFileSync( filePath, contents );
	return filePath;
}

export async function createUniquePng( fileName ) {
	const dataUrl = await browser.execute( () => {
		const canvas = document.createElement( 'canvas' );
		canvas.width = 2;
		canvas.height = 2;
		const context = canvas.getContext( '2d' );
		const pixels = context.createImageData( 2, 2 );
		for ( let i = 0; i < pixels.data.length; i++ ) {
			pixels.data[ i ] = i % 4 === 3 ? 255 : Math.floor( Math.random() * 256 );
		}
		context.putImageData( pixels, 0, 0 );
		return canvas.toDataURL( 'image/png' );
	} );
	return writeTempFile( fileName, Buffer.from( dataUrl.split( ',' )[ 1 ], 'base64' ) );
}

export function createTextFile( fileName, text ) {
	return writeTempFile( fileName, text );
}
