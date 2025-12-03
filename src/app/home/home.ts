import { Component } from '@angular/core';
import { Router, NavigationEnd, RouterOutlet } from '@angular/router';
import { Sidebar } from './sidebar/sidebar';
import { Footer } from './footer/footer';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [Sidebar, RouterOutlet, CommonModule, Footer],
  templateUrl: './home.html',
  styleUrls: ['./home.scss'],
})
export class Home {

}
