# Trading Diary Web App - Implementation Plan

## Overview
A web application for tracking cryptocurrency trading transactions with dual storage (Supabase + Google Sheets backup).

**Tech Stack:**
- Vite v8 + React.js v19 + TypeScript
- Tailwind CSS v4 (Dark Theme)
- shadcn/ui components
- Zustand state management
- Supabase (PostgreSQL)
- Mobile-first responsive design

## Database Schema (Supabase)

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

-- Indexes for filtering, sorting, pagination
create index idx_transactions_date on transactions(date desc);
create index idx_transactions_ticker on transactions(ticker);
create index idx_transactions_broker on transactions(broker);
create index idx_transactions_type on transactions(type);
create index idx_transactions_round on transactions(round);

-- Enable Row Level Security (RLS)
alter table transactions enable row level security;

-- RLS policy: allow all operations (adjust based on auth needs)
create policy "Allow all operations" on transactions
  for all using (true) with check (true);

-- Function to sync with Google Sheets
create or replace function sync_to_google_sheets()
returns trigger as $$
begin
  perform pg_notify('sync_google_sheets', json_build_object(
    'id', NEW.id,
    'broker', NEW.broker,
    'date', NEW.date,
    'type', NEW.type,
    'ticker', NEW.ticker,
    'transacted_units', NEW.transacted_units,
    'transacted_price', NEW.transacted_price,
    'round', NEW.round
  )::text);
  return NEW;
end;
$$ language plpgsql;

create trigger trigger_sync_google_sheets
after insert on transactions
for each row execute function sync_to_google_sheets();

-- Table: brokers
CREATE TABLE brokers (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create index on name for faster lookups
CREATE INDEX idx_brokers_name ON brokers(name);

-- Enable Row Level Security
ALTER TABLE brokers ENABLE ROW LEVEL SECURITY;

-- Create policy to allow all operations
CREATE POLICY "Allow all operations on brokers" ON brokers
  FOR ALL USING (true) WITH CHECK (true);

-- Create function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Create trigger to automatically update updated_at
CREATE TRIGGER update_brokers_updated_at
  BEFORE UPDATE ON brokers
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Insert default brokers
INSERT INTO brokers (name, is_active) VALUES
  ('Binance', true),
  ('OKX', true),
  ('Bybit', true),
  ('Other', true);
```

## Project Structure

```
trading-diary/
├── src/
│   ├── components/
│   │   ├── ui/                    # shadcn/ui components
│   │   ├── layout/
│   │   │   ├── Navbar.tsx
│   │   │   ├── MobileNav.tsx
│   │   │   └── Layout.tsx
│   │   ├── forms/
│   │   │   └── TransactionForm.tsx
│   │   ├── transactions/
│   │   │   ├── TransactionList.tsx
│   │   │   ├── TransactionCard.tsx
│   │   │   ├── TransactionFilters.tsx
│   │   │   ├── TransactionTable.tsx
│   │   │   └── Pagination.tsx
│   │   └── migration/
│   │       ├── MigrationProgress.tsx    # Progress bar
│   │       ├── MigrationLogs.tsx          # Log viewer
│   │       ├── DataPreview.tsx            # CSV preview
│   │       └── MigrationStats.tsx         # Statistics display
│   │   └── common/
│   │       ├── DatePicker.tsx
│   │       ├── BrokerSelect.tsx
│   │       ├── TickerInput.tsx
│   │       └── TypeToggle.tsx
│   ├── pages/
│   │   ├── InputPage.tsx         # Quick transaction input
│   │   ├── ListPage.tsx          # Transaction list with filters
│   │   ├── MigrationPage.tsx     # Google Sheets to Supabase migration
│   │   └── BrokerManagementPage.tsx # Broker CRUD management
│   ├── hooks/
│   │   ├── useTransactions.ts    # Transaction management hook
│   │   ├── useTransactionForm.ts
│   │   ├── useGoogleSheets.ts
│   │   ├── useMigration.ts       # Migration logic hook
│   │   └── useBrokers.ts         # Broker management hook
│   ├── stores/
│   │   ├── transactionStore.ts   # Transaction Zustand store
│   │   └── brokerStore.ts        # Broker Zustand store
│   ├── lib/
│   │   ├── supabase.ts          # Supabase API layer
│   │   ├── brokers.ts           # Broker API layer
│   │   ├── googleSheets.ts      # Google Sheets integration
│   │   ├── utils.ts             # Utility functions
│   │   ├── constants.ts         # Constants
│   │   └── migration.ts         # Migration utilities
│   ├── types/
│   │   └── index.ts
│   ├── App.tsx
│   ├── main.tsx
│   └── index.css
├── design-system/               # UI/UX design system from skill
│   └── trading-diary/
│       └── MASTER.md
├── public/
├── .env
├── PLAN.md                      # This file
└── package.json
```

## Core Types

```typescript
// src/types/index.ts
export interface Transaction {
  id: string;
  broker: string; // Dynamic broker name from Supabase
  date: string; // ISO 8601
  type: 'Buy' | 'Sell';
  ticker: string;
  transactedUnits: number;
  transactedPrice: number;
  round: number;
  totalValue: number;
  createdAt: string;
  updatedAt: string;
}

export interface TransactionInput {
  broker: string;
  date: string;
  type: 'Buy' | 'Sell';
  ticker: string;
  transactedUnits: number;
  transactedPrice: number;
  round: number;
}

export interface Broker {
  id: string;
  name: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface BrokerInput {
  name: string;
  isActive?: boolean;
}

export interface TransactionFilters {
  broker?: string;
  type?: 'Buy' | 'Sell';
  ticker?: string;
  round?: number;
  dateFrom?: string;
  dateTo?: string;
}

export interface PaginationParams {
  page: number;
  limit: number;
  sortBy: keyof Transaction;
  sortOrder: 'asc' | 'desc';
}

export interface PaginatedResult<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

// Migration types
export interface MigrationData {
  broker: string;
  date: string;
  type: 'Buy' | 'Sell';
  ticker: string;
  transactedUnits: number;
  transactedPrice: number;
  round: number;
  rowNumber: number;
}

export interface MigrationLog {
  id: string;
  timestamp: Date;
  rowNumber: number;
  status: 'processing' | 'success' | 'error' | 'skipped';
  message: string;
  data?: Partial<Transaction>;
  error?: string;
}

export interface MigrationState {
  totalRows: number;
  processedRows: number;
  successCount: number;
  errorCount: number;
  isRunning: boolean;
  isPaused: boolean;
  logs: MigrationLog[];
  failedRows: MigrationData[];
}
```

## State Management (Zustand)

```typescript
// src/stores/transactionStore.ts
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { Transaction, TransactionFilters, PaginationParams } from '@/types';

interface TransactionState {
  // List page state
  transactions: Transaction[];
  filters: TransactionFilters;
  pagination: PaginationParams;
  loading: boolean;
  error: string | null;
  total: number;
  lastUsedTicker: string;
  lastUsedBroker: string;
  lastRound: number;
  
  // Actions
  setTransactions: (transactions: Transaction[]) => void;
  setFilters: (filters: TransactionFilters) => void;
  setPagination: (pagination: Partial<PaginationParams>) => void;
  addTransaction: (transaction: Transaction) => void;
  updateTransaction: (id: string, transaction: Partial<Transaction>) => void;
  deleteTransaction: (id: string) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  updateLastUsed: (broker: string, ticker: string, round: number) => void;
  resetFilters: () => void;
}

export const useTransactionStore = create<TransactionState>()(
  persist(
    (set) => ({
      transactions: [],
      filters: {},
      pagination: {
        page: 1,
        limit: 20,
        sortBy: 'date',
        sortOrder: 'desc',
      },
      loading: false,
      error: null,
      total: 0,
      lastUsedTicker: '',
      lastUsedBroker: 'Binance',
      lastRound: 1,
      
      setTransactions: (transactions) => set({ transactions }),
      setFilters: (filters) => set((state) => ({
        filters: { ...state.filters, ...filters },
        pagination: { ...state.pagination, page: 1 },
      })),
      setPagination: (pagination) => set((state) => ({
        pagination: { ...state.pagination, ...pagination },
      })),
      addTransaction: (transaction) => set((state) => ({
        transactions: [transaction, ...state.transactions],
      })),
      updateTransaction: (id, transaction) => set((state) => ({
        transactions: state.transactions.map((t) =>
          t.id === id ? { ...t, ...transaction } : t
        ),
      })),
      deleteTransaction: (id) => set((state) => ({
        transactions: state.transactions.filter((t) => t.id !== id),
      })),
      setLoading: (loading) => set({ loading }),
      setError: (error) => set({ error }),
      updateLastUsed: (broker, ticker, round) => set({
        lastUsedBroker: broker,
        lastUsedTicker: ticker,
        lastRound: round,
      }),
      resetFilters: () => set({
        filters: {},
        pagination: { page: 1, limit: 20, sortBy: 'date', sortOrder: 'desc' },
      }),
    }),
    {
      name: 'transaction-storage',
      partialize: (state) => ({
        lastUsedTicker: state.lastUsedTicker,
        lastUsedBroker: state.lastUsedBroker,
        lastRound: state.lastRound,
      }),
    }
  )
);
```

## Supabase API Layer

```typescript
// src/lib/supabase.ts
import { createClient } from '@supabase/supabase-js';
import { Transaction, TransactionFilters, PaginationParams, PaginatedResult } from '@/types';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = createClient(supabaseUrl, supabaseKey);

export const transactionApi = {
  async create(transaction: Omit<Transaction, 'id' | 'createdAt' | 'updatedAt' | 'totalValue'>) {
    const { data, error } = await supabase
      .from('transactions')
      .insert(transaction)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  },

  async list(
    filters: TransactionFilters,
    pagination: PaginationParams
  ): Promise<PaginatedResult<Transaction>> {
    let query = supabase.from('transactions').select('*', { count: 'exact' });

    if (filters.broker) query = query.eq('broker', filters.broker);
    if (filters.type) query = query.eq('type', filters.type);
    if (filters.ticker) query = query.ilike('ticker', `%${filters.ticker}%`);
    if (filters.round) query = query.eq('round', filters.round);
    if (filters.dateFrom) query = query.gte('date', filters.dateFrom);
    if (filters.dateTo) query = query.lte('date', filters.dateTo);

    query = query
      .order(pagination.sortBy, { ascending: pagination.sortOrder === 'asc' })
      .range(
        (pagination.page - 1) * pagination.limit,
        pagination.page * pagination.limit - 1
      );

    const { data, error, count } = await query;
    if (error) throw error;

    return {
      data: data || [],
      total: count || 0,
      page: pagination.page,
      limit: pagination.limit,
      totalPages: Math.ceil((count || 0) / pagination.limit),
    };
  },

  async getDistinctTickers() {
    const { data, error } = await supabase
      .from('transactions')
      .select('ticker')
      .order('ticker');
    
    if (error) throw error;
    return [...new Set(data?.map(d => d.ticker))];
  },

  async getMaxRoundByTicker(ticker: string) {
    const { data, error } = await supabase
      .from('transactions')
      .select('round')
      .eq('ticker', ticker)
      .order('round', { ascending: false })
      .limit(1);
    
    if (error) throw error;
    return data?.[0]?.round || 1;
  },

  async update(id: string, transaction: Partial<TransactionInput>) {
    const { data, error } = await supabase
      .from('transactions')
      .update({
        broker: transaction.broker,
        date: transaction.date,
        type: transaction.type,
        ticker: transaction.ticker?.toUpperCase(),
        transacted_units: transaction.transactedUnits,
        transacted_price: transaction.transactedPrice,
        round: transaction.round,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .select()
      .single();
    
    if (error) throw error;
    return mapFromDb(data);
  },

  async delete(id: string) {
    const { error } = await supabase
      .from('transactions')
      .delete()
      .eq('id', id);
    
    if (error) throw error;
  },
};
```

## Google Sheets Integration

```typescript
// src/lib/googleSheets.ts
interface GoogleSheetsConfig {
  spreadsheetId: string;
  sheetName: string;
  apiKey?: string;
  accessToken?: string;
}

export const googleSheetsApi = {
  async appendTransaction(
    transaction: {
      broker: string;
      date: string;
      type: string;
      ticker: string;
      transactedUnits: number;
      transactedPrice: number;
      round: number;
    },
    config: GoogleSheetsConfig
  ) {
    // Map to Google Sheets column order: A, B, C, D, E, F, K
    const values = [
      [
        transaction.broker,           // A
        transaction.date,             // B
        transaction.type,             // C
        transaction.ticker,           // D
        transaction.transactedUnits,  // E
        transaction.transactedPrice,  // F
        '',                           // G (empty)
        '',                           // H (empty)
        '',                           // I (empty)
        '',                           // J (empty)
        transaction.round,            // K
      ],
    ];

    const response = await fetch(
      import.meta.env.VITE_GOOGLE_SCRIPT_URL,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'append',
          spreadsheetId: config.spreadsheetId,
          sheetName: config.sheetName,
          values,
        }),
      }
    );

    if (!response.ok) {
      throw new Error('Failed to sync with Google Sheets');
    }

    return await response.json();
  },

  async updateTransaction(
    rowNumber: number,
    transaction: TransactionInput,
    config: GoogleSheetsConfig
  ) {
    const values = [
      transaction.broker,
      transaction.date,
      transaction.type,
      transaction.ticker.toUpperCase(),
      transaction.transactedUnits,
      transaction.transactedPrice,
      '', '', '', '',
      transaction.round,
    ];

    const response = await fetch(
      import.meta.env.VITE_GOOGLE_SCRIPT_URL,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'update',
          spreadsheetId: config.spreadsheetId,
          sheetName: config.sheetName,
          rowNumber,
          values,
        }),
      }
    );

    if (!response.ok) {
      throw new Error('Failed to update Google Sheets');
    }

    return await response.json();
  },

  async deleteTransaction(
    rowNumber: number,
    config: GoogleSheetsConfig
  ) {
    const response = await fetch(
      import.meta.env.VITE_GOOGLE_SCRIPT_URL,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'delete',
          spreadsheetId: config.spreadsheetId,
          sheetName: config.sheetName,
          rowNumber,
        }),
      }
    );

    if (!response.ok) {
      throw new Error('Failed to delete from Google Sheets');
    }

    return await response.json();
  },
};

// Google Apps Script (deploy as Web App):
/*
function doPost(e) {
  const data = JSON.parse(e.postData.contents);
  const sheet = SpreadsheetApp.openById(data.spreadsheetId)
    .getSheetByName(data.sheetName);
  
  sheet.appendRow(data.values[0]);
  
  return ContentService.createTextOutput(JSON.stringify({
    success: true,
    row: sheet.getLastRow()
  })).setMimeType(ContentService.MimeType.JSON);
}
*/
```

## Page 1: Input Form Component

**Key Features:**
- Quick transaction entry
- Pre-populated with last used values
- Buy/Sell toggle with color coding
- Real-time validation
- Dual submission (Supabase + Google Sheets)
- Success toast notification
- Form reset after submission (keeps broker/ticker for consecutive entries)

**Fields:**
1. Broker (Select: Binance, OKX, Bybit, Ascendex, Other)
2. Date (Date picker, default today)
3. Type (Toggle: Buy/Sell)
4. Ticker (Text input, uppercase)
5. Transacted Units (Number, 8 decimal places)
6. Price per Unit (Number, 2 decimal places)
7. Round (Number, user input allowed)

## Page 2: List Page Features

**Features:**
- Server-side pagination (20 items per page)
- Search by ticker
- Filter by: Broker, Type, Round, Date range
- Sort by: Date, Ticker, Broker, Type, Total Value (click to toggle asc/desc)
- Mobile-optimized card layout
- Refresh button
- Total count display

**Transaction Card Mobile Layout:**
```
┌─────────────────────────────┐
│ BTC/USD    Buy     $50,000  │
│ Binance  •  Round 3         │
│ 0.001 BTC @ $100,000/unit   │
│ 2024-01-15                  │
└─────────────────────────────┘
```

## Design System (Dark Theme)

From design-system/trading-diary/MASTER.md:

**Colors:**
- Background: #020617 (deep black)
- Cards: #1E293B (slate)
- Primary Text: #F8FAFC (white)
- Accent: #22C55E (green for positive/profit)
- Secondary: #0F172A

**Typography:**
- Primary: Fira Sans
- Monospace: Fira Code (for numbers)

**Components:**
- Cards with dark background (#1E293B)
- Green buttons for primary actions
- Red for Sell type indicators
- Smooth transitions (150-300ms)
- Cursor pointer on all interactive elements

## Setup Commands

```bash
# 1. Initialize project
npm create vite@latest trading-diary -- --template react-ts

# 2. Install dependencies
cd trading-diary
npm install

# 3. Install shadcn/ui with dark base color
npx shadcn@latest init --yes --template vite --base-color slate

# 4. Install required shadcn components
npx shadcn add button card input label select table badge sonner

# 5. Install additional dependencies
npm install zustand @supabase/supabase-js react-hook-form zod @hookform/resolvers lucide-react

# 6. Install dev dependencies
npm install -D tailwindcss@4 postcss autoprefixer
```

## Environment Variables

Create `.env` file:

```env
# Supabase
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key

# Google Sheets
VITE_GOOGLE_SHEETS_ID=your_google_sheets_id
VITE_GOOGLE_SCRIPT_URL=your_apps_script_web_app_url
```

## Implementation Checklist

### Phase 1: Setup
- [x] Initialize Vite project with React + TypeScript
- [x] Setup shadcn/ui with dark theme
- [x] Install all dependencies
- [x] Create Supabase project
- [x] Run SQL schema in Supabase (transactions table)
- [x] Run SQL schema in Supabase (brokers table)
- [x] Setup Google Apps Script for Sheets integration
- [x] Configure environment variables

### Phase 2: Core Infrastructure
- [x] Create types definitions
- [x] Setup Zustand store with persistence
- [x] Implement Supabase API layer
- [x] Implement Google Sheets API layer
- [x] Create utility functions
- [x] Setup routing (React Router)

### Phase 3: UI Components
- [x] Layout components (Navbar, MobileNav)
- [x] Common components (DatePicker, BrokerSelect, etc.)
- [x] TransactionCard component
- [x] TransactionFilters component
- [x] Pagination component
- [x] Toast notifications (sonner)

### Phase 4: Pages
- [x] InputPage with TransactionForm
- [x] ListPage with filters, sorting, pagination
- [x] Responsive layout testing

### Phase 5: Integration & Testing
- [x] Test form submission (Supabase + Google Sheets)
- [x] Test pagination and filtering
- [x] Test mobile responsiveness
- [x] Error handling
- [x] Loading states

### Phase 6: Polish
- [x] Dark theme verification
- [x] Mobile-first design review
- [x] Performance optimization
- [x] Add keyboard shortcuts
- [x] Test on real devices

### Phase 7: Quick Wins (UI Fixes)
- [x] Fix Select dropdown transparency issue
- [x] Update Buy/Sell color coding in TransactionCard
- [x] Update Buy/Sell color coding in TransactionForm
- [x] Add visual indicators (border-left) for transaction type
- [x] Add Edit/Delete buttons UI to TransactionCard

### Phase 8: CRUD Operations
- [x] Add Supabase API `update` method
- [x] Add Supabase API `delete` method
- [x] Add Zustand store `updateTransaction` action
- [x] Add Zustand store `deleteTransaction` action
- [x] Create Edit modal/inline form for transactions
- [x] Implement update flow with Google Sheets sync
- [x] Implement delete with confirmation dialog
- [x] Add undo functionality for delete (toast action)
- [x] Update TransactionCard with working Edit/Delete actions

### Phase 9: Migration Page
- [x] Create MigrationPage component
- [x] Create CSV data parser
- [x] Build data preview component (show first 5 rows)
- [x] Build validation logic for required fields
- [x] Create Progress component with percentage
- [x] Create MigrationLog component with real-time updates
- [x] Implement batch insert to Supabase
- [x] Add migration statistics (total, success, failed)
- [x] Add error report download (CSV)
- [x] Add retry failed rows functionality
- [x] Add cancel/pause migration functionality
- [x] Test with sample Google Sheets data

### Phase 10: Broker Management
- [x] Create brokers table in Supabase
- [x] Create broker types (Broker, BrokerInput interfaces)
- [x] Create broker API layer (CRUD operations)
- [x] Create broker Zustand store
- [x] Create useBrokers hook
- [x] Create BrokerManagementPage with full CRUD
- [x] Update TransactionForm to use dynamic brokers
- [x] Update TransactionFilters to use dynamic brokers
- [x] Remove hardcoded BROKERS from constants
- [x] Add Broker Management link to Navbar
- [x] Add Switch component for active/inactive toggle
- [x] Update README with broker management docs

## Key Implementation Notes

1. **Mobile-First**: All components start at 375px, scale up with sm:/md:/lg:
2. **Dark Theme**: Use design system colors consistently
3. **Dual Storage**: Always save to Supabase first, then Google Sheets
4. **Dynamic Brokers**: Brokers are stored in Supabase, not hardcoded
   - Default brokers: Binance, OKX, Bybit, Other
   - Inactive brokers are hidden from transaction forms
   - Broker names are case-sensitive in transactions table
5. **Pagination**: Server-side only, never load all data
6. **UX**: Persist last used broker/ticker/round for quick consecutive entries
7. **Error Handling**: Show toast notifications for all errors
8. **Validation**: Use Zod for form validation
9. **Accessibility**: Visible focus states, keyboard navigation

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

## API Endpoints Summary

### Transactions

| Action | Method | Endpoint | Description |
|--------|--------|----------|-------------|
| Create | POST | supabase.table('transactions').insert() | Add new transaction |
| List | GET | supabase.table('transactions').select() | Get paginated list |
| Update | PATCH | supabase.table('transactions').update() | Update transaction |
| Delete | DELETE | supabase.table('transactions').delete() | Delete transaction |
| Tickers | GET | supabase.table('transactions').select('ticker') | Get distinct tickers |
| Max Round | GET | supabase.table('transactions').select('round') | Get max round by ticker |
| Sync | POST | Google Apps Script URL | Backup to Sheets |
| Migrate | POST | supabase.table('transactions').insert() (batch) | Bulk import |

### Brokers

| Action | Method | Endpoint | Description |
|--------|--------|----------|-------------|
| Create | POST | supabase.table('brokers').insert() | Add new broker |
| List | GET | supabase.table('brokers').select() | Get all brokers |
| List Active | GET | supabase.table('brokers').select().eq('is_active', true) | Get active brokers only |
| Update | PATCH | supabase.table('brokers').update() | Update broker name/status |
| Delete | DELETE | supabase.table('brokers').delete() | Delete broker |
| Toggle Active | PATCH | supabase.table('brokers').update({is_active}) | Activate/deactivate broker |

---

**Next Steps:**
1. Run setup commands
2. Configure Supabase and Google Sheets
3. Follow Phase 1-10 implementation checklist
4. Run SQL migrations (brokers table first, then transactions)
5. Reference design-system/trading-diary/MASTER.md for UI guidelines

## Completed Features (All Implemented ✅)

The following features have been successfully implemented:

### 1. Transaction Update & Delete ✅

**Implemented:**
- ✅ Add `update` method to Supabase API layer
- ✅ Add `update` method to Zustand store
- ✅ Create Edit button on TransactionCard
- ✅ Show TransactionForm in edit mode with pre-filled data
- ✅ Update both Supabase and Google Sheets (if synced)
- ✅ Add confirmation toast on success
- ✅ Add `delete` method to Supabase API layer
- ✅ Add `delete` method to Zustand store
- ✅ Add Delete button on TransactionCard with confirmation dialog
- ✅ Delete from both Supabase and Google Sheets
- ✅ Show confirmation dialog before delete
- ✅ Add undo option (toast action) for accidental deletes

### 2. Color Coding Improvements ✅

**Implemented:**
- ✅ **Buy**: Green (#22C55E) consistently across UI
  - Badge background: #22C55E with dark text
  - Card border-left: 4px solid green
  - Button: Green background
- ✅ **Sell**: Red (#EF4444) consistently across UI
  - Badge background: #EF4444 with white text
  - Card border-left: 4px solid red
  - Button: Red background

**CSS Classes Added:**
```css
.transaction-card.buy { border-left: 4px solid var(--primary); }
.transaction-card.sell { border-left: 4px solid var(--destructive); }
.type-badge-buy { background-color: var(--primary); color: var(--primary-foreground); }
.type-badge-sell { background-color: var(--destructive); color: var(--destructive-foreground); }
```

### 3. Fix Select Component Transparency ✅

**Implemented:**
- ✅ Fixed z-index issues with dropdown
- ✅ Added proper background colors
- ✅ Updated SelectContent component with bg-card and border styles

### 4. Google Sheets to Supabase Migration Page ✅

**Page: `/migrate` - Fully Implemented**

**Features:**
- ✅ Input: Paste Google Sheets data (CSV)
- ✅ Preview: Show first 5 rows to verify data format
- ✅ Validation: Check for required fields
- ✅ Progress Bar: Show migration progress
- ✅ Logs: Real-time log of migration status with color coding
- ✅ Stats: Total rows, successful imports, failed imports
- ✅ Retry: Option to retry failed rows only
- ✅ Download: Export failed rows as CSV

### 5. Broker Management System ✅ (NEW)

**Page: `/brokers` - Fully Implemented**

**Database:**
- ✅ Created `brokers` table in Supabase
- ✅ Fields: id, name, is_active, created_at, updated_at
- ✅ Default brokers: Binance, OKX, Bybit, Other
- ✅ Index on name column for fast lookups
- ✅ RLS policies for security

**Features:**
- ✅ List all brokers with status indicators
- ✅ Add new broker (dialog with validation)
- ✅ Edit broker name (dialog)
- ✅ Toggle active/inactive status (switch component)
- ✅ Delete broker with confirmation
- ✅ Statistics cards (active/total count)
- ✅ Real-time updates via Zustand store

**Integration:**
- ✅ TransactionForm uses dynamic brokers from Supabase
- ✅ TransactionFilters uses dynamic brokers
- ✅ Only active brokers appear in dropdowns
- ✅ Removed hardcoded BROKERS array from constants
- ✅ Added Broker Management link to Navbar

---

## Future Features (To Be Implemented)

*No pending features - all planned features have been implemented!*
  error?: string;
}
```

**Migration Flow:**
1. User pastes/pastes CSV data from Google Sheets
2. System validates format (checks column order)
3. User clicks "Start Migration"
4. Progress bar shows % complete
5. Logs update in real-time below progress bar
6. On completion, show summary stats
7. Option to download error report (CSV of failed rows)

**CSV Format Expected:**
```
Broker,Date,Type,Ticker,Transacted Units,Transacted Price,,,,,Round
Binance,2024-01-15,Buy,BTC,0.001,50000,,,,,1
OKX,2024-01-16,Sell,ETH,1.5,3000,,,,,2
```

**Progress Bar Component:**
```typescript
<Progress value={progress} className="w-full" />
<div className="flex justify-between text-sm">
  <span>{processedRows} / {totalRows} rows</span>
  <span>{Math.round(progress)}%</span>
</div>
```

**Log Component:**
```typescript
<div className="h-64 overflow-y-auto border rounded-lg p-4 bg-muted font-mono text-sm space-y-1">
  {logs.map((log) => (
    <div key={log.id} className={cn(
      log.status === 'success' && 'text-green-500',
      log.status === 'error' && 'text-red-500',
      log.status === 'processing' && 'text-blue-500',
    )}>
      [{log.timestamp.toLocaleTimeString()}] Row {log.rowNumber}: {log.message}
    </div>
  ))}
</div>
```

### Implementation Order:

**Phase 7: Quick Wins (1-2 days)**
1. Fix Select dropdown transparency
2. Update Buy/Sell colors in TransactionCard and Form
3. Add Edit/Delete buttons to TransactionCard (UI only)

**Phase 8: CRUD Operations (2-3 days)**
1. Add Supabase update/delete methods
2. Implement Edit flow (modal or inline)
3. Implement Delete with confirmation
4. Update Google Sheets on edit/delete (if applicable)

**Phase 9: Migration Page (2-3 days)**
1. Create MigrationPage component
2. Build CSV parser
3. Build progress tracking system
4. Build log viewer component
5. Test with sample data

### Updated API Endpoints Summary

| Action | Method | Endpoint | Description |
|--------|--------|----------|-------------|
| Create | POST | supabase.table('transactions').insert() | Add new transaction |
| List | GET | supabase.table('transactions').select() | Get paginated list |
| Update | PATCH | supabase.table('transactions').update() | Update transaction |
| Delete | DELETE | supabase.table('transactions').delete() | Delete transaction |
| Tickers | GET | supabase.table('transactions').select('ticker') | Get distinct tickers |
| Max Round | GET | supabase.table('transactions').select('round') | Get max round by ticker |
| Sync | POST | Google Apps Script URL | Backup to Sheets |
| Migrate | POST | supabase.table('transactions').insert() (batch) | Bulk import |
