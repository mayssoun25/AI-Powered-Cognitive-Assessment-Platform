import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators, FormArray } from '@angular/forms';
import { ReactiveFormsModule } from '@angular/forms';
import { HttpClient, HttpHeaders, HttpErrorResponse } from '@angular/common/http';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { HeaderComponent } from '../header/header.component';
import { FooterComponent } from '../footer/footer.component';
import { ProfessionalSidebarComponent } from "../professional-sidebar/professional-sidebar.component";
@Component({
  selector: 'app-add-question',
  templateUrl: './create-test.component.html',
  styleUrls: ['./create-test.component.css'],
  imports: [ReactiveFormsModule, CommonModule, HeaderComponent, FooterComponent, ProfessionalSidebarComponent],
  standalone: true
})
export class AddQuestionComponent implements OnInit {
  private apiUrl = 'http://localhost:5000'; 

  questionForm: FormGroup;
  categories = ['logical', 'numerical', 'memory'];
  difficulties = [
    { value: 1, label: 'Easy' },
    { value: 2, label: 'Medium' },
    { value: 3, label: 'Hard' }
  ];
  evaluationMethods = ['binary', 'partial'];
  isLoading = false;
  errorMessage = '';
  successMessage = '';

  constructor(
    private fb: FormBuilder,
    private http: HttpClient,
    private router: Router
  ) {
    this.questionForm = this.fb.group({
      title: ['', [Validators.required, Validators.minLength(10)]],
      description: [''],
      question: ['', [Validators.required, Validators.minLength(10)]],
      options: this.fb.array([
        this.fb.control('', Validators.required),
        this.fb.control('', Validators.required)
      ]),
      correctAnswer: ['', Validators.required],
      category: ['', Validators.required],
      difficulty: [1, Validators.required],
      evaluationMethod: ['binary', Validators.required],
      points: [1, [Validators.required, Validators.min(1)]],
      explanation: [''],
      memorizationContent: ['']
    });
  }

  ngOnInit(): void {}

  get options() {
    return this.questionForm.get('options') as FormArray;
  }

  addOption() {
    this.options.push(this.fb.control('', Validators.required));
  }

  removeOption(index: number) {
    if (this.options.length > 2) {
      this.options.removeAt(index);
    }
  }

  onSubmit(): void {
    if (this.questionForm.valid) {
      this.isLoading = true;
      this.errorMessage = '';
      this.successMessage = '';

      const formData = {
        title: this.questionForm.value.title,
        description: this.questionForm.value.description,
        question: this.questionForm.value.question,
        options: this.questionForm.value.options,
        correct_answer: this.questionForm.value.correctAnswer,
        category: this.questionForm.value.category,
        difficulty: this.questionForm.value.difficulty,
        evaluation_method: this.questionForm.value.evaluationMethod,
        points: this.questionForm.value.points,
        explanation: this.questionForm.value.explanation,
        memorization_content: this.questionForm.value.memorizationContent
      };

      const token = localStorage.getItem('access_token');
        console.log('JWT Token being sent:', token); // Debug log

      if (!token) {
        this.handleError('No authentication token found');
        return;
      }
  try {
    const tokenPayload = JSON.parse(atob(token.split('.')[1]));
    console.log('Token payload:', tokenPayload);
  } catch (e) {
    console.warn('Could not decode token:', e);
  }
      const headers = new HttpHeaders({
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      });

      this.http.post(`${this.apiUrl}/api/questions/add-test`, formData, { headers })
        .subscribe({
          next: (response: any) => this.handleSuccess(response),
          error: (error: HttpErrorResponse) => this.handleError(error)
        });
    } else {
      this.markFormGroupTouched(this.questionForm);
    }
  }

  private handleSuccess(response: any): void {
    this.isLoading = false;
    
    if (response.success) {
      this.successMessage = 'Question added successfully!';
      this.resetForm();
    } else {
      this.errorMessage = response.error || 'Failed to add question';
    }
  }

  private handleError(error: HttpErrorResponse | string): void {
    this.isLoading = false;
    
    if (typeof error === 'string') {
      this.errorMessage = error;
      return;
    }

    if (error.status === 403) {
      this.errorMessage = 'Only professionals can create questions.';
    } else if (error.error?.error) {
      this.errorMessage = error.error.error;
    } else {
      this.errorMessage = 'An error occurred while adding the question';
    }

    console.error('Error:', error);
  }

  private resetForm(): void {
    this.questionForm.reset();
    // Keep only two options
    while (this.options.length > 2) {
      this.options.removeAt(0);
    }
    // Reset default values
    this.questionForm.patchValue({
      difficulty: 1,
      evaluationMethod: 'binary',
      points: 1
    });
  }

  private markFormGroupTouched(formGroup: FormGroup): void {
    Object.values(formGroup.controls).forEach(control => {
      control.markAsTouched();
      if (control instanceof FormGroup) {
        this.markFormGroupTouched(control);
      }
    });
  }

  cancel(): void {
    if (this.questionForm.dirty) {
      if (confirm('Are you sure you want to discard your changes?')) {
        this.router.navigate(['/questions']);
      }
    } else {
      this.router.navigate(['/questions']);
    }
  }
}