import { useState } from 'react';
import { useMigration } from '@/hooks/useMigration';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { parseCSV, exportFailedRowsToCSV } from '@/lib/migration';
import { Download, Play, Pause, RotateCcw, AlertCircle, CheckCircle, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

export function MigrationPage() {
  const [csvInput, setCsvInput] = useState('');
  const [previewData, setPreviewData] = useState<ReturnType<typeof parseCSV>>([]);
  const [showPreview, setShowPreview] = useState(false);
  
  const {
    totalRows,
    processedRows,
    successCount,
    errorCount,
    isRunning,
    isPaused,
    logs,
    failedRows,
    parseData,
    startMigration,
    pauseMigration,
    resumeMigration,
    resetMigration,
    retryFailed,
    progress,
  } = useMigration();

  const handleParsePreview = () => {
    const data = parseData(csvInput);
    setPreviewData(data.slice(0, 5));
    setShowPreview(true);
  };

  const handleStartMigration = () => {
    const data = parseData(csvInput);
    startMigration(data);
  };

  const handleDownloadFailed = () => {
    const csv = exportFailedRowsToCSV(failedRows);
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'failed-rows.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'success':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'error':
        return <AlertCircle className="h-4 w-4 text-red-500" />;
      case 'processing':
        return <Loader2 className="h-4 w-4 text-blue-500 animate-spin" />;
      default:
        return null;
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Migrate from Google Sheets</h1>
        <p className="text-muted-foreground">
          Import your trading history from Google Sheets to Supabase
        </p>
      </div>

      {/* Input Section */}
      <Card>
        <CardHeader>
          <CardTitle>Step 1: Paste CSV Data</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Copy and paste the data from your Google Sheet (including the header row). Expected format:
          </p>
          <code className="block bg-muted p-2 rounded text-xs font-mono">
            Broker,Date,Type,Ticker,Transacted Units,Transacted Price,,,,,Round
          </code>
          <Textarea
            placeholder="Paste your CSV data here..."
            value={csvInput}
            onChange={(e) => setCsvInput(e.target.value)}
            className="min-h-[200px] font-mono text-sm"
            disabled={isRunning}
          />
          <div className="flex gap-2">
            <Button 
              onClick={handleParsePreview}
              disabled={!csvInput.trim() || isRunning}
              variant="outline"
            >
              Preview Data
            </Button>
            <Button 
              onClick={handleStartMigration}
              disabled={!csvInput.trim() || isRunning || previewData.length === 0}
            >
              <Play className="h-4 w-4 mr-2" />
              Start Migration
            </Button>
            {isRunning && (
              <Button
                onClick={isPaused ? resumeMigration : pauseMigration}
                variant="outline"
              >
                {isPaused ? (
                  <>
                    <Play className="h-4 w-4 mr-2" />
                    Resume
                  </>
                ) : (
                  <>
                    <Pause className="h-4 w-4 mr-2" />
                    Pause
                  </>
                )}
              </Button>
            )}
            {(processedRows > 0 || isRunning) && (
              <Button onClick={resetMigration} variant="ghost">
                <RotateCcw className="h-4 w-4 mr-2" />
                Reset
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Preview Section */}
      {showPreview && previewData.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Step 2: Preview First 5 Rows</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border">
                    <th className="text-left p-2">Broker</th>
                    <th className="text-left p-2">Date</th>
                    <th className="text-left p-2">Type</th>
                    <th className="text-left p-2">Ticker</th>
                    <th className="text-right p-2">Units</th>
                    <th className="text-right p-2">Price</th>
                    <th className="text-right p-2">Round</th>
                  </tr>
                </thead>
                <tbody>
                  {previewData.map((row, idx) => (
                    <tr key={idx} className="border-b border-border/50">
                      <td className="p-2">{row.broker}</td>
                      <td className="p-2">{row.date}</td>
                      <td className="p-2">
                        <span className={cn(
                          "px-2 py-1 rounded text-xs font-medium",
                          row.type === 'Buy' ? 'type-badge-buy' : 'type-badge-sell'
                        )}>
                          {row.type}
                        </span>
                      </td>
                      <td className="p-2 font-semibold">{row.ticker}</td>
                      <td className="p-2 text-right font-mono">{row.transactedUnits}</td>
                      <td className="p-2 text-right font-mono">{row.transactedPrice}</td>
                      <td className="p-2 text-right">{row.round}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-sm text-muted-foreground mt-2">
              Showing {previewData.length} of {totalRows} rows
            </p>
          </CardContent>
        </Card>
      )}

      {/* Progress Section */}
      {(isRunning || processedRows > 0) && (
        <Card>
          <CardHeader>
            <CardTitle>Migration Progress</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Progress value={progress} className="w-full" />
            <div className="flex justify-between text-sm">
              <span>{processedRows} / {totalRows} rows processed</span>
              <span>{Math.round(progress)}%</span>
            </div>
            <div className="grid grid-cols-3 gap-4 text-center">
              <div className="p-3 bg-muted rounded-lg">
                <div className="text-2xl font-bold text-green-500">{successCount}</div>
                <div className="text-xs text-muted-foreground">Success</div>
              </div>
              <div className="p-3 bg-muted rounded-lg">
                <div className="text-2xl font-bold text-red-500">{errorCount}</div>
                <div className="text-xs text-muted-foreground">Failed</div>
              </div>
              <div className="p-3 bg-muted rounded-lg">
                <div className="text-2xl font-bold">{totalRows}</div>
                <div className="text-xs text-muted-foreground">Total</div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Logs Section */}
      {logs.length > 0 && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Migration Logs</CardTitle>
            {failedRows.length > 0 && (
              <div className="flex gap-2">
                <Button onClick={handleDownloadFailed} variant="outline" size="sm">
                  <Download className="h-4 w-4 mr-2" />
                  Download Failed Rows
                </Button>
                <Button onClick={retryFailed} variant="outline" size="sm">
                  <RotateCcw className="h-4 w-4 mr-2" />
                  Retry Failed
                </Button>
              </div>
            )}
          </CardHeader>
          <CardContent>
            <div className="h-64 overflow-y-auto border rounded-lg p-4 bg-muted font-mono text-sm space-y-2">
              {logs.map((log) => (
                <div 
                  key={log.id} 
                  className={cn(
                    "flex items-start gap-2",
                    log.status === 'success' && 'text-green-600',
                    log.status === 'error' && 'text-red-600',
                    log.status === 'processing' && 'text-blue-600',
                  )}
                >
                  {getStatusIcon(log.status)}
                  <span className="text-muted-foreground shrink-0">
                    [{log.timestamp.toLocaleTimeString()}]
                  </span>
                  {log.rowNumber > 0 && (
                    <span className="text-muted-foreground shrink-0">
                      Row {log.rowNumber}:
                    </span>
                  )}
                  <span>{log.message}</span>
                  {log.error && (
                    <span className="text-red-400 text-xs">({log.error})</span>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
