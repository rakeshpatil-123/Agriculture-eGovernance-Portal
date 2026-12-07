import { Pipe, PipeTransform } from '@angular/core';
import { GenericService } from '../../_service/generic/generic.service';

// <img [src]="photoUrl | secureFile | async">: loads applicant images through a one-time link
@Pipe({ name: 'secureFile', standalone: true })
export class SecureFilePipe implements PipeTransform {
  constructor(private genericService: GenericService) {}

  transform(url: string | null | undefined): Promise<string | null> {
    if (!url) return Promise.resolve(null);
    return this.genericService.getSecureFileBlobUrl(url).catch(() => null);
  }
}
