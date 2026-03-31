# Trading Diary

A modern web application for tracking cryptocurrency trading transactions with dual storage (Supabase + Google Sheets backup).

## Features

- **Quick Transaction Input**: Fast form with pre-populated last-used values
- **Transaction List**: Server-side pagination, filtering, and sorting
- **Edit & Delete**: Update or remove transactions with confirmation dialogs
- **Broker Management**: CRUD operations for brokers (add, edit, activate/deactivate, delete)
- **Dynamic Broker List**: Brokers are stored in Supabase and can be managed via UI
- **Dual Storage**: Supabase (primary) + Google Sheets (backup/external)
- **Mobile-First Design**: Fully responsive from 375px to desktop
- **Dark Theme**: OLED-friendly dark mode with green accents
- **Color Coding**: Buy = Green, Sell = Red throughout the UI
- **Real-time Updates**: Auto-refresh on form submission
- **Smart Persistence**: Last used broker/ticker/round remembered
- **Data Migration**: Import CSV data from Google Sheets to Supabase with progress tracking

## Tech Stack

- **Vite v8** - Build tool
- **React.js v19** - UI library
- **TypeScript** - Type safety
- **Tailwind CSS v4** - Styling
- **shadcn/ui** - Component library
- **Zustand** - State management
- **Supabase** - PostgreSQL backend
- **React Hook Form + Zod** - Form handling & validation

## Project Structure

```
trading-diary/
├── src/
│   ├── components/
│   │   ├── ui/                    # shadcn/ui components
│   │   ├── layout/                # Navbar, Layout
│   │   ├── forms/                 # TransactionForm
│   │   └── transactions/          # TransactionCard, Filters, Pagination
│   ├── pages/
│   │   ├── InputPage.tsx         # Quick transaction input
│   │   ├── ListPage.tsx          # Transaction list
│   │   ├── MigrationPage.tsx     # Google Sheets to Supabase migration
│   │   └── BrokerManagementPage.tsx # Broker CRUD management
│   ├── hooks/
│   │   ├── useTransactions.ts    # Transaction management hook
│   │   ├── useMigration.ts     # Migration logic hook
│   │   └── useBrokers.ts         # Broker management hook
│   ├── stores/
│   │   ├── transactionStore.ts   # Transaction Zustand store
│   │   └── brokerStore.ts         # Broker Zustand store
│   ├── lib/
│   │   ├── supabase.ts          # Supabase API layer
│   │   ├── brokers.ts           # Broker API layer
│   │   ├── googleSheets.ts      # Google Sheets integration
│   │   ├── utils.ts             # Utility functions
│   │   ├── constants.ts         # Constants
│   │   └── migration.ts         # Migration utilities
│   ├── types/
│   │   └── index.ts             # TypeScript types
│   ├── App.tsx                  # Main app with routing
│   ├── main.tsx                 # Entry point
│   └── index.css                # Global styles (dark theme)
├── .env.example                 # Environment variables template
├── PLAN.md                      # Implementation plan
└── README.md                    # This file
```

## Setup Instructions

### 1. Prerequisites

- Node.js 18+ and npm
- Supabase account (free tier works)
- Google account (for Google Sheets)

### 2. Install Dependencies

```bash
cd trading-diary
npm install
```

### 3. Configure Supabase

1. Create a new Supabase project at https://supabase.com
2. Go to SQL Editor
3. Run the SQL schema from `supabase/migrations/001_create_brokers_table.sql` to create the brokers table
4. Run the SQL schema from `PLAN.md` to create the transactions table and related indexes

```sql
-- Table: transactions
create table transactions (
  id uuid default gen_random_uuid() primary key,
  broker text not null,
  date timestamp with time zone not null,
  type text not null check (type in ('Buy', 'Sell')),
  ticker text not null,
  transacted_units decimal(20, 8) not null,
  transacted_price decimal(20, 2) not null,
  round integer not null default 1,
  total_value decimal(30, 2) generated always as (transacted_units * transacted_price) stored,
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now()
);

-- Indexes
create index idx_transactions_date on transactions(date desc);
create index idx_transactions_ticker on transactions(ticker);
create index idx_transactions_broker on transactions(broker);
create index idx_transactions_type on transactions(type);
create index idx_transactions_round on transactions(round);

-- Enable RLS
alter table transactions enable row level security;
create policy "Allow all operations" on transactions
  for all using (true) with check (true);
```

4. Get your Supabase URL and anon key from Project Settings → API

### 4. Configure Google Sheets

1. Create a new Google Sheet
2. Open Extensions → Apps Script
3. Replace the code with the following:

```javascript
function doPost(e) {
  try {
    const data = JSON.parse(e.postData.contents);
    
    if (!data.spreadsheetId || !data.sheetName || !data.values) {
      return ContentService.createTextOutput(JSON.stringify({
        success: false,
        error: 'Missing required fields'
      })).setMimeType(ContentService.MimeType.JSON);
    }
    
    const spreadsheet = SpreadsheetApp.openById(data.spreadsheetId);
    let sheet = spreadsheet.getSheetByName(data.sheetName);
    
    if (!sheet) {
      sheet = spreadsheet.insertSheet(data.sheetName);
      sheet.appendRow([
        'Broker', 'Date', 'Type', 'Ticker', 'Transacted Units', 
        'Transacted Price', '', '', '', '', 'Round'
      ]);
    }
    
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

function doOptions() {
  return ContentService.createTextOutput('')
    .setMimeType(ContentService.MimeType.TEXT)
    .setHeader('Access-Control-Allow-Origin', '*')
    .setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS')
    .setHeader('Access-Control-Allow-Headers', 'Content-Type');
}
```

4. Save the project and click "Deploy" → "New deployment"
5. Choose "Web app" type
6. Set "Who has access" to "Anyone"
7. Copy the Web App URL
8. Copy your Google Sheet ID from the URL (the long string in `/d/.../edit`)

### 5. Environment Variables

Copy `.env.example` to `.env` and fill in your credentials:

```bash
cp .env.example .env
```

Edit `.env`:

```env
# Supabase
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key

# Google Sheets
VITE_GOOGLE_SHEETS_ID=your-google-sheet-id
VITE_GOOGLE_SCRIPT_URL=https://script.google.com/macros/s/YOUR_SCRIPT_ID/exec
```

### 6. Run Development Server

```bash
npm run dev
```

Open http://localhost:5173 in your browser.

### 7. Build for Production

```bash
npm run build
```

The built files will be in the `dist/` directory.

## Usage

### Adding Transactions

1. Navigate to "Add Transaction" page
2. Fill in the form:
   - **Broker**: Select from your configured brokers (manage in Brokers page)
   - **Date**: Defaults to today
   - **Type**: Buy (green) or Sell (red) - color-coded throughout the app
   - **Ticker**: e.g., BTC, ETH (auto-uppercase)
   - **Units**: Amount transacted (supports decimals)
   - **Price per Unit**: Price in USD
   - **Round**: Trading round number
3. Click "Save Transaction"
4. Data is saved to both Supabase and Google Sheets

### Viewing Transactions

1. Navigate to "Transactions" page
2. Each transaction card shows:
   - **Green left border**: Buy transactions
   - **Red left border**: Sell transactions
   - Green/Red badge for transaction type
3. Use filters:
   - Search by ticker
   - Filter by broker, type, or round
   - Date range picker
4. Sort by clicking column headers
5. Change page size (10/20/50/100 per page)
6. Navigate pages with pagination controls

### Editing & Deleting Transactions

1. Navigate to "Transactions" page
2. Find the transaction you want to edit or delete
3. Click the **Edit** (pencil) or **Delete** (trash) button
4. For editing: Update the fields in the modal and click "Update Transaction"
5. For deletion: Confirm the deletion in the dialog
6. Deleted transactions show an undo option in the toast notification

### Migrating from Google Sheets

1. Navigate to "Migrate" page
2. Copy your data from Google Sheets (including headers)
3. Paste the CSV data into the text area
4. Click "Preview Data" to verify the first 5 rows
5. Click "Start Migration" to begin importing
6. Monitor the progress bar and real-time logs
7. Failed rows can be downloaded as CSV for retry
8. Use "Retry Failed" button to attempt importing failed rows again

### Managing Brokers

1. Navigate to "Brokers" page
2. View all brokers (both active and inactive)
3. **Add a new broker**: Click "Add Broker" button and enter the name
4. **Edit a broker**: Click the pencil icon to rename
5. **Toggle active status**: Use the switch to activate/deactivate
   - Active brokers appear in transaction forms
   - Inactive brokers are hidden but not deleted
6. **Delete a broker**: Click the trash icon (permanent deletion)

**Default Brokers**: Binance, OKX, Bybit, Other (auto-created on setup)

### Mobile Usage

The app is fully responsive:
- Works on phones (375px+)
- Touch-friendly inputs
- Collapsible navigation on mobile
- Optimized card layouts

## Google Sheets Column Mapping

| Column | Data |
|--------|------|
| A | Broker |
| B | Date |
| C | Type |
| D | Ticker |
| E | Transacted Units |
| F | Transacted Price |
| K | Round |

Columns G-J are intentionally left empty for your use.

## Development

### Key Features

- **Form Validation**: Zod schema validates all inputs
- **State Management**: Zustand with localStorage persistence
- **API Layer**: Modular Supabase and Google Sheets functions
- **Type Safety**: Full TypeScript coverage
- **Responsive**: Mobile-first Tailwind CSS
- **Dark Theme**: CSS custom properties for easy theming

### Adding New Features

1. Define types in `src/types/index.ts`
2. Add API methods in `src/lib/supabase.ts` or `src/lib/googleSheets.ts`
3. Update store if needed in `src/stores/transactionStore.ts`
4. Create/update components
5. Update pages

### Design System

Colors from `design-system/trading-diary/MASTER.md`:
- Background: #020617 (deep black)
- Cards: #1E293B (slate)
- Primary: #22C55E (green)
- Text: #F8FAFC (white)
- Fonts: Fira Sans / Fira Code

## Troubleshooting

### Supabase Connection Issues

- Verify `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in `.env`
- Check Supabase dashboard for API status
- Ensure RLS policies are configured

### Google Sheets Sync Failed

- Verify `VITE_GOOGLE_SCRIPT_URL` is correct
- Check Apps Script deployment settings (must be "Anyone")
- Look at Apps Script execution logs
- Verify `VITE_GOOGLE_SHEETS_ID` matches your sheet

### Build Errors

- Ensure all dependencies installed: `npm install`
- Check TypeScript: `npx tsc --noEmit`
- Clear cache: `rm -rf node_modules && npm install`

## Deployment

### Static Hosting (Recommended)

1. Build: `npm run build`
2. Deploy `dist/` folder to:
   - Vercel
   - Netlify
   - GitHub Pages
   - Any static host

### Environment Variables on Hosting

Set these in your hosting platform:
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`
- `VITE_GOOGLE_SHEETS_ID`
- `VITE_GOOGLE_SCRIPT_URL`

## License

MIT License - feel free to use and modify!

## Support

For issues or questions:
1. Check the PLAN.md for implementation details
2. Review the code comments
3. Check browser console for errors
4. Verify all environment variables are set
