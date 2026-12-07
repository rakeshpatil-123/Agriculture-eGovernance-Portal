// login.component.ts
import {
  Component,
  OnDestroy,
  OnInit,
} from '@angular/core';
import {
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { CommonModule } from '@angular/common';
import { IlogiInputComponent } from '../../../customInputComponents/ilogi-input/ilogi-input.component';
import { GenericService } from '../../../_service/generic/generic.service';
import { Router } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { LoaderService } from '../../../_service/loader/loader.service';
import { finalize } from 'rxjs';
import { MatSnackBar } from '@angular/material/snack-bar';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    IlogiInputComponent,
    MatIconModule,
  ],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss'],
})
export class LoginComponent implements OnInit, OnDestroy {
  loginForm: FormGroup;
  images: string[] = ['assets/images/Login_ Page_ Banner.png'];
  currentImageIndex = 0;
  previousImageIndex = 0;
  private intervalId: any;
  goToForgetPassword: boolean = false;

  captchaId: string = '';
  captchaImage: string = '';
  basePath: string = '';

  constructor(
    private fb: FormBuilder,
    private genericService: GenericService,
    private loaderService: LoaderService,
    private router: Router,
    private _matSnackBar: MatSnackBar
  ) {
    this.loginForm = this.fb.group({
      user_name: ['', Validators.required],
      password: ['', Validators.required],
      captchaInput: ['', Validators.required],
    });
  }

  ngOnInit(): void {
    this.basePath = this.getBasePath();
    // ensure URIs are encoded and images are preloaded
    this.images = this.images.map((src) => encodeURI(src));
    this.images.forEach((src) => {
      const img = new Image();
      img.src = src;
    });
    this.startCarousel();
    this.reloadCaptcha();
  }

  ngOnDestroy(): void {
    if (this.intervalId) clearInterval(this.intervalId);
  }

  startCarousel(): void {
    if (this.images.length <= 1) return;
    this.intervalId = setInterval(() => {
      this.previousImageIndex = this.currentImageIndex;
      this.currentImageIndex = (this.currentImageIndex + 1) % this.images.length;
    }, 4500);
  }

  goTo() {
    // navigate to forgot password route
    void this.router.navigate(['page/forgot-password']);
  }

  onSubmit(): void {
    const escapeHtmlInline = (unsafe: string | null | undefined): string => {
      const s = (unsafe || '').toString();
      return s
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
    };

    if (this.loginForm.valid) {
      const payload = {
        user_name: this.loginForm.value.user_name,
        password: this.loginForm.value.password,
        captcha_id: this.captchaId,
        captcha: this.loginForm.value.captchaInput,
      };
      this.loaderService.showLoader();

      this.genericService
        .loginUser(payload)
        .pipe(finalize(() => this.loaderService.hideLoader()))
        .subscribe({
          next: (response) => {
            if (response.status === 0 && response.password_reset_required === true) {
              this.goToForgetPassword = true;
              return;
            }
            if (response?.token) {
              this.goToForgetPassword = false;
              localStorage.setItem('token', response.token);
              this.router.navigate(['/dashboard/home']);
            }

            // preserve your session-store behaviour
            const missing = this.genericService.storeSessionData(response, false);

            localStorage.setItem('userName', response.data.authorized_person_name || '');
            localStorage.setItem('userRole', response.data.user_type || '');
            localStorage.setItem('email_id', response.data.email_id || '');
            localStorage.setItem('deptId', response.data.department_id || '');
            localStorage.setItem('deptName', response.data.department_name || '');
            localStorage.setItem('hierarchy', response.data.hierarchy || '');
            localStorage.setItem('designation', response.data.designation || '');
            localStorage.setItem('district', response.data.district || '');
            localStorage.setItem('subdivision', response.data.subdivision || '');
            localStorage.setItem('ulb', response.data.ulb || '');
            localStorage.setItem('ward', response.data.ward || '');
            localStorage.setItem('userId', response.data.id || '');
            localStorage.setItem('bin', response.data.bin || '');

            this.genericService.openSnackBar('Login successful!', 'Success');
            this.genericService.setLoginStatus(true);

            this.loginForm.reset();
          },
          error: (err) => {
            this.reloadCaptcha(); // the server accepts each CAPTCHA once, so get a new one after any failure
            const isInvalidCredentials =
              !!err &&
              !!err.error &&
              err.error.status === 0 &&
              String(err.error.message || '').trim().toLowerCase() === 'invalid credentials';

            if (isInvalidCredentials) {
              const snackRef = this._matSnackBar.open(
                'Invalid Credentials. Pls Re-try. Or reset your password.',
                'Forgot password',
                { duration: 3000, horizontalPosition: 'center', verticalPosition: 'top' }
              );
              snackRef.onAction().subscribe(() => {
                const forgotPasswordPath = this.getRedirectUrl('/page/forgot-password');
                window.location.href = window.location.origin + forgotPasswordPath;
              });
              return;
            }

            this.genericService.openSnackBar('Login failed. Please check your credentials.', 'X');

            if (err && err.error && err.error.status === 0) {
              this.genericService.openSnackBar(err.error.message, 'X');
            }
            if (err === 401 || err?.status === 401 || err?.status === 400) {
              this.loginForm.get('user_name')?.setErrors({ invalid: true });
              this.loginForm.get('password')?.setErrors({ invalid: true });
            }

            const message = err && err.error && err.error.message ? err.error.message : err?.message || 'Login failed. Please try again later.';
            const escaped = escapeHtmlInline(message);

            Swal.fire({
              title: 'Login failed',
              html: `<p style="color:var(--swal-muted); margin-bottom:6px;">${escaped}</p>
                     <p style="color:var(--swal-muted); font-size:0.9rem; margin-top:8px;">If the problem persists, contact support.</p>`,
              icon: 'error',
              confirmButtonText: 'OK',
              customClass: {
                popup: 'custom-professional-popup show-swal-animate',
                confirmButton: 'custom-professional-confirm',
              },
            });

            this.genericService.openSnackBar(message, 'Error');
          },
        });
    } else {
      this.genericService.openSnackBar('Please fill in all fields correctly.', 'Error');
    }
  }

  private escapeHtml(unsafe: string | null | undefined): string {
    const s = (unsafe || '').toString();
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#039;');
  }

  reloadCaptcha(): void {
    this.loginForm.get('captchaInput')?.reset();
    this.genericService.getCaptcha().subscribe({
      next: (res) => {
        this.captchaId = res.captcha_id;
        this.captchaImage = res.image;
      },
      error: () => this.genericService.openSnackBar('Could not load CAPTCHA. Please click refresh.', 'Error'),
    });
  }

private getBasePath(): string {
  if (typeof window === 'undefined') return '';

  const baseEl = document.querySelector('base');
  return baseEl?.getAttribute('href')?.replace(/\/$/, '') || '';
}

resolvePath(path: string): string {
  if (!path) return path;

  // absolute URL → return as is
  if (/^[a-zA-Z][a-zA-Z\d+\-.]*:\/\//.test(path)) {
    return path;
  }

  const p = path.startsWith('/') ? path : '/' + path;
  const base = this.getBasePath();

  // if app is running under /onlineservice
  if (base.includes('/onlineservice')) {
    // avoid duplicate
    if (p.startsWith('/onlineservice')) {
      return p;
    }
    return '/onlineservice' + p;
  }

  // normal app (no onlineservice)
  return p;
}


  getRedirectUrl(path: string): string {
    if (!path) return path;
    if (/^[a-zA-Z][a-zA-Z\d+\-.]*:\/\//.test(path)) {
      return path;
    }

    const p = path.startsWith('/') ? path : '/' + path;

    const baseEl = document.querySelector('base');
    const baseHref = baseEl?.getAttribute('href')?.replace(/\/$/, '') || '';

    return baseHref + p;
  }
}