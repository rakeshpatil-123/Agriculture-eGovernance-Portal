import { Component } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { IlogiInputComponent } from '../../../customInputComponents/ilogi-input/ilogi-input.component';
import { GenericService } from '../../../_service/generic/generic.service';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-admin-login',
  standalone: true,
  imports: [ReactiveFormsModule, IlogiInputComponent, CommonModule],
  templateUrl: './admin-login.component.html',
  styleUrls: ['./admin-login.component.scss']
})
export class AdminLoginComponent {
  adminLoginForm: FormGroup;
  loading = false;
  captchaId: string = '';
  captchaImage: string = '';
  captchaError: string = '';

  constructor(private fb: FormBuilder, private genericService: GenericService) {
    this.adminLoginForm = this.fb.group({
      user_name: ['', [Validators.required]],
      password: ['', [Validators.required]],
      captchaInput: ['', [Validators.required]]   // captcha input
    });

    this.generateCaptcha();
  }

  // CAPTCHA is made and checked on the server; each one works for a single login attempt
  generateCaptcha() {
    this.adminLoginForm.patchValue({ captchaInput: '' });
    this.captchaError = '';
    this.genericService.getCaptcha().subscribe({
      next: (res) => {
        this.captchaId = res.captcha_id;
        this.captchaImage = res.image;
      },
      error: () => (this.captchaError = 'Could not load captcha. Please click refresh.'),
    });
  }

  onSubmit() {
    if (this.adminLoginForm.invalid) {
      this.genericService.openSnackBar(
        'Please fill in all fields correctly.',
        'Error'
      );
      return;
    }

    this.loading = true;
    const payload = {
      user_name: this.adminLoginForm.value.user_name,
      password: this.adminLoginForm.value.password,
      captcha_id: this.captchaId,
      captcha: this.adminLoginForm.value.captchaInput,
    };

    this.genericService.loginAdmin(payload).subscribe({
      next: (response) => {
        this.loading = false;
        this.genericService.storeSessionData(response, true);

        this.genericService.openSnackBar('Admin login successful!', 'Success');
        this.genericService.setLoginStatus(true);

        console.log('Admin logged in:', response);

        this.adminLoginForm.reset();
        this.generateCaptcha();
      },
      error: (error) => {
        this.loading = false;
        console.error('Admin login failed:', error);
        const errorMessage =
          error?.error?.message || 'Invalid credentials, please try again.';
        this.genericService.openSnackBar(errorMessage, 'Error');
        this.generateCaptcha();
      },
    });
  }
}
