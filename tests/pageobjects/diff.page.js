import Page from 'wdio-mediawiki/Page.js';

class DiffPage extends Page {
	get heading() {
		return $( '#firstHeading' );
	}

	get olderRevisionHeader() {
		return $( '#mw-diff-otitle1' );
	}

	get newerRevisionHeader() {
		return $( '#mw-diff-ntitle1' );
	}

	get olderRevisionLink() {
		return $( '#mw-diff-otitle1 a[href*="oldid="]' );
	}

	get newerRevisionLink() {
		return $( '#mw-diff-ntitle1 a[href*="oldid="]' );
	}

	get addedLines() {
		return $$( 'table.diff td.diff-addedline' );
	}

	get deletedLines() {
		return $$( 'table.diff td.diff-deletedline' );
	}

	get addedLine() {
		return $( 'table.diff td.diff-addedline' );
	}

	get deletedLine() {
		return $( 'table.diff td.diff-deletedline' );
	}

	get addedLineInsertion() {
		return $( 'table.diff td.diff-addedline ins.diffchange' );
	}

	get deletedLineDeletion() {
		return $( 'table.diff td.diff-deletedline del.diffchange' );
	}

	get unchangedLine() {
		return $( 'table.diff td.diff-context.diff-side-added' );
	}

	get newerEditLink() {
		return $( '#differences-nextlink' );
	}

	get revisionInfo() {
		return $( '#mw-revision-info' );
	}

	get displayedContent() {
		return $( '#mw-content-text .mw-parser-output' );
	}

	get pageInfoEditCount() {
		return $( '#mw-pageinfo-edits td:last-child' );
	}

	get rollbackMessage() {
		return $( '#mw-content-text p' );
	}

	async open( title, oldId, diff ) {
		await super.openTitle( title, { oldid: oldId, diff } );
	}

	async openRevision( title, oldId ) {
		await super.openTitle( title, { oldid: oldId } );
	}

	async openPage( title ) {
		await super.openTitle( title );
	}

	async openInfo( title ) {
		await super.openTitle( title, { action: 'info' } );
	}
}

export default new DiffPage();
