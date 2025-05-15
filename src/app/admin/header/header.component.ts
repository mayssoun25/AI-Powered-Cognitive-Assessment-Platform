import { Component, EventEmitter, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule],
  templateUrl: './header.component.html',
  styleUrls: ['./header.component.css']
})
export class HeaderComponent {
  @Output() search = new EventEmitter<string>();
  @Output() logout = new EventEmitter<void>();

  onSearch(event: Event) {
    event.preventDefault();
    const searchTerm = (event.target as HTMLFormElement).querySelector('input')?.value;
    if (searchTerm) {
      this.search.emit(searchTerm);
    }
  }

  onLogout() {
    this.logout.emit();
  }
}