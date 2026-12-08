import Page from 'wdio-mediawiki/Page.js';

class EditWatchlistPage extends Page {
	get form() {
		return $( '#watchlist-edit-form' );
	}

	get removeButton() {
		return $( '.mw-editwatchlist-remove-selected' );
	}

	get successMessage() {
		return $( '#mw-content-text .cdx-message--success' );
	}

	title( name ) {
		return this.form.$( `=${ name }` );
	}

	checkbox( name ) {
		return this.form.$( `input.watchlist-item-checkbox[value="${ name }"]` );
	}

	async open( search ) {
		await super.openTitle( 'Special:EditWatchlist', { search } );
	}

	async remove( name ) {
		await this.checkbox( name ).click();
		await this.removeButton.click();
	}
}

export default new EditWatchlistPage();
