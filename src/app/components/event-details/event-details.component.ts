import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, ActivatedRoute, Router } from '@angular/router';
import { CartService } from '../../core/services/cart.service';
import { Subscription } from 'rxjs';
import { Event, TicketTier } from '../../core/models/event.model';
import { MOCK_EVENTS } from '../../core/mock/mock-events.data';
import { EventService } from '../../core/services/event.service';
import { AnalyticsService } from '../../core/services/analytics.service';
import { PixelService } from '../../core/services/pixel.service';
import { EventAdditionalDetailDto, EventDetailDto } from '../../core/models/DTOs/event.DTO.model';
import { FormatDatePipe } from '../../core/pipes/format-date.pipe';
import { OrganizationType } from '../../core/models/Enums/event.enums';
import { OrganizationFilterPipe } from '../../core/pipes/custom/organization-filter.pipe';
import { FormatTimePipe } from '../../core/pipes/common/time-format.pipe';
import { DurationPipe } from '../../core/pipes/common/duration.pipe';

@Component({
  selector: 'app-event-details',
  standalone: true,
  imports: [CommonModule, RouterModule, FormatDatePipe, OrganizationFilterPipe, FormatTimePipe, DurationPipe],
  templateUrl: './event-details.component.html',
  styleUrls: ['./event-details.component.scss']
})
export class EventDetailsComponent implements OnInit {
  event: EventDetailDto | null = null;
  loading: boolean = true;
  inactive: boolean = false; // event is hidden (inactive) and no valid preview key
  cartItemCount: number = 0;
  OrganizationType = OrganizationType;
  // Add these properties
  selectedSection: string = '';
  private cartStateSubscription: Subscription | undefined;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private cartService: CartService,
    private eventService: EventService,
    private analytics: AnalyticsService,
    private pixel: PixelService
  ) {}

  ngOnInit(): void {
    this.route.params.subscribe(params => {
      const eventId = params['id'];
      // ?preview=<key> lets an admin view an inactive (hidden) event.
      const preview = this.route.snapshot.queryParamMap.get('preview');
      this.loadEventDetails(eventId, preview);
    });

    this.cartStateSubscription = this.cartService.currentCartState$.subscribe({
      next: (state) => {
        // Calculate count from cart items
        this.cartItemCount = state.items.reduce((count, item) => count + item.quantity, 0);
      }
    });
  }

  ngOnDestroy(): void {
    if (this.cartStateSubscription) {
      this.cartStateSubscription.unsubscribe();
    }
  }

  loadEventDetails(idOrSlug: string, preview?: string | null): void {
    this.loading = true;
    // {idOrSlug} is passed straight to the API, which accepts either the event GUID or a title
    // slug (e.g. /events/anarkali-2027) and resolves it server-side in this one call.
    this.eventService.getEventDetails(idOrSlug, preview).subscribe({
      next: (event) => {
        this.event = event;
        this.analytics.trackPageView(this.router.url, `Event Detail – ${event.title}`);
        this.pixel.viewContent(event.id);
        this.loading = false;
      },
      error: (error) => {
        console.error('Error loading event:', error);
        // 403 => event is inactive (hidden from the public).
        this.inactive = error?.status === 403;
        this.loading = false;
      }
    });
  }

  // Turns a title into a URL slug, e.g. "Anarkali 2027!" -> "anarkali-2027".
  // MUST match the server-side SlugGenerator.Slugify so the shared link resolves.
  private slugify(input: string): string {
    return (input || '')
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '') // strip diacritics
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  navigateToSeatSelection(): void {
    if (this.event && !this.event.isPast) {
      this.router.navigate(['/events', this.event.id, 'seatmap']); //seatstheatre

    }
  }


  formatDate(date: Date): string {
    return new Intl.DateTimeFormat('en-UK', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric'
    }).format(date);
  }

  formatPrice(price: number): string {
    return new Intl.NumberFormat('en-UK', {
      style: 'currency',
      currency: 'GBP',
      minimumFractionDigits: 2
    }).format(price);
  }

  getEventImage(): string {
    if (!this.event) return '';
    return this.event.bannerImage || this.event.thumbnailImage || 'assets/images/events/default-banner.jpg';
  }


  getDuration(): string {
    if (!this.event) return '';
    const start = new Date(`${this.event.startDate.toDateString()} ${this.event.startTime}`);
    const end = new Date(`${this.event.endDate.toDateString()} ${this.event.endTime}`);
    const diffMs = end.getTime() - start.getTime();
    const hours = Math.floor(diffMs / (1000 * 60 * 60));
    const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
    
    if (hours > 0) {
      return `${hours} hour${hours > 1 ? 's' : ''} ${minutes > 0 ? `${minutes} minute${minutes > 1 ? 's' : ''}` : ''}`;
    }
    return `${minutes} minutes`;
  }



selectSection(section: string): void {
  this.selectedSection = this.selectedSection === section ? '' : section;
}

getSectionAvailability(section: string): number {
  // This is a mock method - in real app, you'd get this from your data
  const availabilityMap: { [key: string]: number } = {
    'VIP': 85,
    'Premium': 420,
    'Standard': 1850,
    'Balcony': 2500
  };
  return availabilityMap[section] || 0;
}


get importantDetails(): EventAdditionalDetailDto[] {
  return this.event?.additionalDetails?.filter(d => d.isVisible && d.typeDisplay === 'IMPORTANT') ?? [];
}

get policyDetails(): EventAdditionalDetailDto[] {
  return this.event?.additionalDetails?.filter(d => d.isVisible && d.typeDisplay === 'POLICY') ?? [];
}

get infoDetails(): EventAdditionalDetailDto[] {
  return this.event?.additionalDetails?.filter(d => d.isVisible && (d.typeDisplay === 'GENERAL' || d.typeDisplay === 'NOTE')) ?? [];
}

get hasAdditionalInfo(): boolean {
  return (this.policyDetails.length + this.infoDetails.length) > 0;
}

get organizersWithContact() {
  return (this.event?.sponsors ?? []).filter(
    s => s.type === OrganizationType.Organizer && (s.contactPhone || s.contactEmail)
  );
}

get automaticCoupons() {
  return (this.event?.coupons ?? []).filter(c => c.isAutomatic && c.isValid);
}

scrollToSection(sectionId: string): void {
  const element = document.getElementById(sectionId);
  if (element) {
    element.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

shareEvent(): void {
  // Share the pretty slug URL (e.g. /events/anarkali-2027) rather than the current /events/<guid>.
  const shareUrl = this.event?.title
    ? `${window.location.origin}/events/${this.slugify(this.event.title)}`
    : window.location.href;

  if (navigator.share && this.event) {
    navigator.share({
      title: this.event.title,
      text: this.event.shortDescription,
      url: shareUrl,
    });
  } else {
    // Fallback copy to clipboard
    navigator.clipboard.writeText(shareUrl);
    //alert('Link copied to clipboard!');
  }
}

saveEvent(): void {
  // Implement save to favorites
  //alert('Event saved to your favorites!');
}

splitPhones(phone: string): string[] {
  return phone.split(',').map(p => p.trim()).filter(p => p.length > 0);
}

whatsappLink(phone: string): string {
  const cleaned = phone.replace(/[\s\-\(\)]/g, '');
  const number = cleaned.startsWith('+') ? cleaned.slice(1) : cleaned;
  return `https://wa.me/${number}`;
}
}