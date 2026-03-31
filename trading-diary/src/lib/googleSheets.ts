import type { TransactionInput, GoogleSheetsConfig } from '@/types';

export const googleSheetsApi = {
  async appendTransaction(
    transaction: TransactionInput,
    config?: Partial<GoogleSheetsConfig>
  ): Promise<{ success: boolean; row?: number; error?: string }> {
    const spreadsheetId = config?.spreadsheetId || import.meta.env.VITE_GOOGLE_SHEETS_ID;
    const sheetName = config?.sheetName || 'Transactions';
    const scriptUrl = import.meta.env.VITE_GOOGLE_SCRIPT_URL;

    if (!scriptUrl) {
      console.warn('Google Script URL not configured. Skipping Google Sheets sync.');
      return { success: false, error: 'Google Script URL not configured' };
    }

    if (!spreadsheetId) {
      console.warn('Google Sheets ID not configured. Skipping Google Sheets sync.');
      return { success: false, error: 'Google Sheets ID not configured' };
    }

    // Map to Google Sheets column order: A, B, C, D, E, F, K
    // Columns G, H, I, J are left empty as per the original sheet structure
    const values = [
      [
        transaction.broker,           // A: Broker
        transaction.date,             // B: Date
        transaction.type,             // C: Type
        transaction.ticker.toUpperCase(), // D: Ticker
        transaction.transactedUnits,  // E: Transacted Units
        transaction.transactedPrice,  // F: Transacted Price
        '',                           // G: (empty)
        '',                           // H: (empty)
        '',                           // I: (empty)
        '',                           // J: (empty)
        transaction.round,            // K: Round
      ],
    ];

    try {
      const response = await fetch(scriptUrl, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action: 'append',
          spreadsheetId,
          sheetName,
          values,
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`HTTP ${response.status}: ${errorText}`);
      }

      const result = await response.json();
      
      if (!result.success) {
        throw new Error(result.error || 'Unknown error from Google Script');
      }

      return { 
        success: true, 
        row: result.row 
      };
    } catch (error) {
      console.error('Google Sheets sync error:', error);
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Unknown error' 
      };
    }
  },
};

/*
Google Apps Script Code (deploy as Web App):

function doPost(e) {
  try {
    const data = JSON.parse(e.postData.contents);
    
    // Validate required fields
    if (!data.spreadsheetId || !data.sheetName || !data.values) {
      return ContentService.createTextOutput(JSON.stringify({
        success: false,
        error: 'Missing required fields: spreadsheetId, sheetName, or values'
      })).setMimeType(ContentService.MimeType.JSON);
    }
    
    // Open spreadsheet and sheet
    const spreadsheet = SpreadsheetApp.openById(data.spreadsheetId);
    let sheet = spreadsheet.getSheetByName(data.sheetName);
    
    // Create sheet if it doesn't exist
    if (!sheet) {
      sheet = spreadsheet.insertSheet(data.sheetName);
      // Add headers
      sheet.appendRow([
        'Broker', 'Date', 'Type', 'Ticker', 'Transacted Units', 
        'Transacted Price', '', '', '', '', 'Round'
      ]);
    }
    
    // Append the row
    sheet.appendRow(data.values[0]);
    
    return ContentService.createTextOutput(JSON.stringify({
      success: true,
      row: sheet.getLastRow()
    })).setMimeType(ContentService.MimeType.JSON);
    
  } catch (error) {
    return ContentService.createTextOutput(JSON.stringify({
      success: false,
      error: error.toString()
    })).setMimeType(ContentService.MimeType.JSON);
  }
}

// Allow CORS
function doOptions() {
  return ContentService.createTextOutput('')
    .setMimeType(ContentService.MimeType.TEXT)
    .setHeader('Access-Control-Allow-Origin', '*')
    .setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS')
    .setHeader('Access-Control-Allow-Headers', 'Content-Type');
}
*/
