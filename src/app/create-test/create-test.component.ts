import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ReactiveFormsModule } from '@angular/forms';

@Component({
  selector: 'app-add-question',
  templateUrl: './create-test.component.html',
  styleUrls: ['./create-test.component.scss'],
  imports: [ReactiveFormsModule]
})

export class AddQuestionComponent implements OnInit {
  questionForm: FormGroup;

constructor(private fb: FormBuilder) {
  this.questionForm = this.fb.group({
    title: ['', Validators.required],
    description: ['', Validators.required],
  });
}
  ngOnInit(): void {
    this.initializeForm();
  }

  initializeForm(): void {
    this.questionForm = this.fb.group({
      title: ['', Validators.required],
      description: ['', Validators.required],
      question: ['', Validators.required],
      evaluationMethod: ['binary', Validators.required],
      points: [1, [Validators.required, Validators.min(1)]]
    });
  }

  onSubmit(): void {
    if (this.questionForm.valid) {
      console.log('Form submitted:', this.questionForm.value);
      // Here you would typically send the data to your backend
      // this.questionService.addQuestion(this.questionForm.value).subscribe(...);
    }
  }

  cancel(): void {
    // Reset form or navigate away
    this.questionForm.reset();
    // Or this.router.navigate(['/some-route']);
  }
}