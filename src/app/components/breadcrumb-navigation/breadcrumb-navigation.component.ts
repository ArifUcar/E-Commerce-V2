import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';

export interface BreadcrumbItem {
  label: string;
  path?: string;
  isActive?: boolean;
}

@Component({
  selector: 'app-breadcrumb-navigation',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <nav class="breadcrumb-nav" aria-label="Breadcrumb">
      <ol class="breadcrumb-list">
        <li class="breadcrumb-item" *ngFor="let item of breadcrumbs; let last = last">
          <ng-container *ngIf="!last; else lastItem">
            <a 
              *ngIf="item.path" 
              [routerLink]="item.path"
              class="breadcrumb-link"
              (click)="onBreadcrumbClick(item, $event)"
            >
              {{ item.label }}
            </a>
            <span *ngIf="!item.path" class="breadcrumb-text">
              {{ item.label }}
            </span>
          </ng-container>
          
          <ng-template #lastItem>
            <span class="breadcrumb-text active" [attr.aria-current]="'page'">
              {{ item.label }}
            </span>
          </ng-template>
          
          <span 
            *ngIf="!last" 
            class="breadcrumb-separator" 
            aria-hidden="true"
          >
            /
          </span>
        </li>
      </ol>
    </nav>
  `,
  styleUrls: ['./breadcrumb-navigation.component.scss']
})
export class BreadcrumbNavigationComponent {
  @Input() breadcrumbs: BreadcrumbItem[] = [];
  @Input() showHome: boolean = true;
  @Input() homeLabel: string = 'Ana Sayfa';
  @Input() homePath: string = '/';
  
  @Output() breadcrumbClick = new EventEmitter<BreadcrumbItem>();

  constructor(private router: Router) {}

  ngOnInit(): void {
    if (this.showHome && this.breadcrumbs.length > 0) {
      // Add home breadcrumb if not already present
      const firstItem = this.breadcrumbs[0];
      if (firstItem.path !== this.homePath) {
        this.breadcrumbs.unshift({
          label: this.homeLabel,
          path: this.homePath,
          isActive: false
        });
      }
    }
  }

  onBreadcrumbClick(item: BreadcrumbItem, event: Event): void {
    this.breadcrumbClick.emit(item);
    
    // If no custom handler, use default navigation
    if (!this.breadcrumbClick.observed && item.path) {
      this.router.navigate([item.path]);
    }
  }

  // Helper method to generate breadcrumbs from route
  static generateBreadcrumbsFromRoute(route: any, router: Router): BreadcrumbItem[] {
    const breadcrumbs: BreadcrumbItem[] = [];
    let currentRoute = route;
    let url = '';

    while (currentRoute.children.length > 0) {
      const childrenRoutes = currentRoute.children;
      let breadcrumbRoute;

      for (const route of childrenRoutes) {
        if (route.outlet === 'primary') {
          const routeSnapshot = route.snapshot;
                       url += '/' + routeSnapshot.url.map((segment: any) => segment.path).join('/');
          
          if (routeSnapshot.data && routeSnapshot.data['breadcrumb']) {
            breadcrumbRoute = {
              label: routeSnapshot.data['breadcrumb'],
              path: url,
              isActive: false
            };
          } else if (routeSnapshot.params && routeSnapshot.params['id']) {
            // For dynamic routes, you might want to fetch the actual label
            breadcrumbRoute = {
              label: routeSnapshot.params['id'],
              path: url,
              isActive: false
            };
          }
          
          if (breadcrumbRoute) {
            breadcrumbs.push(breadcrumbRoute);
          }
        }
      }
      currentRoute = childrenRoutes[0];
    }

    return breadcrumbs;
  }
}
