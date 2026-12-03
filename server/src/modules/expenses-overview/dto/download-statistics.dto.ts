export interface DownloadStatisticsRequestDto {
    start: Date | null;
    end: Date | null;
    format: 'week' | 'month' | 'year';
    fileType: 'pdf' | 'csv' | 'xlsx';
    walletId: string;
}