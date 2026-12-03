import { Module } from '@nestjs/common';
import { FileExportService } from './file-export.service';

@Module({
  providers: [FileExportService],
  exports: [FileExportService],
})
export class FileExportModule {}
