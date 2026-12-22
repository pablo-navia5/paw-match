import { Component, inject, OnInit, signal, HostListener } from '@angular/core';
import { PetService } from '../../../../shared/services/pet.service';
import { PetResponse } from '../../../../shared/models/pet.model';
import { AuthService } from '../../../auth/services/auth.service';
import { InteractionService } from '../../../../shared/services/interaction.service';
import { Router, RouterLink } from '@angular/router';
import { ThemeToggle } from '../../../../shared/components/theme-toggle/theme-toggle';
import { LoadingService } from '../../../../core/services/loading.service';
import { AlertService } from '../../../../core/services/alert.service';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { LanguageSwitcher } from '../../../../shared/components/language-switcher/language-switcher';

@Component({
  imports: [RouterLink, ThemeToggle, TranslatePipe, LanguageSwitcher],
  standalone: true,
  selector: 'app-user-dashboard-page',
  styleUrl: './user-dashboard-page.scss',
  templateUrl: './user-dashboard-page.html',
})
export class UserDashboardPageComponent implements OnInit {
  private petService = inject(PetService);
  private authService = inject(AuthService);
  private router = inject(Router);
  private interactionService = inject(InteractionService);
  public loadingService = inject(LoadingService);
  private alertService = inject(AlertService);
  private translate = inject(TranslateService);

  private readonly PAGE_SIZE = 10;
  private readonly PREFETCH_THRESHOLD = 2;

  isImageLoading = signal<boolean>(true);
  isFetchingFeed = signal<boolean>(false);
  hasMorePets = signal<boolean>(true);
  isInteracting = signal<boolean>(false);

  pets = signal<PetResponse[]>([]);
  currentIndex = signal<number>(0);

  showMatchAnimation = signal<boolean>(false);
  matchedPetName = signal<string>('');
  isProfileMenuOpen = signal<boolean>(false);
  currentPhotoIndex = signal<number>(0);

  get currentPet() {
    return this.pets()[this.currentIndex()];
  }

  get currentPetPhotos(): string[] {
    const pet = this.currentPet;
    if (!pet) return [];

    if (pet.photos && pet.photos.length > 0) return pet.photos;
    return [];
  }

  nextPhoto(event: Event) {
    event.stopPropagation();
    const photos = this.currentPetPhotos;
    if (this.currentPhotoIndex() < photos.length - 1) {
      this.isImageLoading.set(true);
      this.currentPhotoIndex.update((i) => i + 1);
    }
  }

  prevPhoto(event: Event) {
    event.stopPropagation();
    if (this.currentPhotoIndex() > 0) {
      this.isImageLoading.set(true);
      this.currentPhotoIndex.update((i) => i - 1);
    }
  }

  toggleProfileMenu() {
    this.isProfileMenuOpen.update((val) => !val);
  }

  ngOnInit() {
    this.loadMorePets()
  }

  private loadMorePets() {
    const userSession = this.authService.currentUser();
    if (!userSession?.databaseId || this.isFetchingFeed() || !this.hasMorePets()) {
      return;
    }

    const currentPets = this.pets();
    const lastId = currentPets.length > 0 ? currentPets[currentPets.length - 1].id : undefined;

    this.isFetchingFeed.set(true);

    this.petService.getUserFeed(userSession.databaseId, this.PAGE_SIZE, lastId).subscribe({
      next: (newPets) => {
        if (newPets.length < this.PAGE_SIZE) {
          this.hasMorePets.set(false);
        }

        if (newPets.length > 0) {
          this.pets.update((existing) => [...existing, ...newPets]);
        }
        this.isFetchingFeed.set(false);
      },
      error: (err) => {
        this.isFetchingFeed.set(false);
        this.alertService.showError(this.translate.instant('USER.ALERTS.ERROR_GET_PETS'));
        console.error('Error al descargar el feed:', err);
      },
    });
  }

  private advanceToNextPet() {
    this.isImageLoading.set(true);
    this.currentPhotoIndex.set(0);
    this.currentIndex.update((i) => i + 1);

    const remaining = this.pets().length - 1 - this.currentIndex();
    if (remaining <= this.PREFETCH_THRESHOLD && this.hasMorePets()) {
      this.loadMorePets();
    }
  }

  nextPet(action: 'like' | 'pass') {
    const userSession = this.authService.currentUser();
    const pet = this.currentPet;

    if (!userSession?.databaseId || !pet || this.isInteracting()) return;

    this.isInteracting.set(true);

    this.interactionService
      .createInteraction(userSession.databaseId, pet.id, action)
      .subscribe({
        next: (response) => {
          this.isInteracting.set(false);
          if (response.hasMatch) {
            this.matchedPetName.set(pet.name);
            this.showMatchAnimation.set(true);
          } else {
            this.advanceToNextPet();
          }
        },
        error: (err) => {
          this.isInteracting.set(false);
          this.alertService.showError(this.translate.instant('USER.ALERTS.ERROR_INTERACT'));
          console.error('Error al registrar la acción:', err);
          if (err.status === 400) {
            this.alertService.showError(this.translate.instant('USER.ALERTS.ERROR_HAVE_INTERACT'));
            this.advanceToNextPet();
          }
        },
      });
  }

  @HostListener('window:keydown', ['$event'])
  handleKeyboardEvent(event: KeyboardEvent) {
    if (this.isInteracting() || this.showMatchAnimation() || !this.currentPet) {
      return;
    }

    if (event.key === 'ArrowLeft') {
      this.nextPet('pass');
    } else if (event.key === 'ArrowRight') {
      this.nextPet('like');
    }
  }

  closeMatchPopup() {
    this.showMatchAnimation.set(false);
    this.advanceToNextPet();
  }

  logout() {
    this.authService.logout();
  }

  goToProfile() {
    this.router.navigate(['/user-panel/profile']);
  }

  onImageLoad() {
    this.isImageLoading.set(false);
  }

  getOptimizedImage(url: string | undefined | null, name: string): string {
    if (!url) {
      return `https://placehold.co/600x800/ffefe5/ff7e67?text=${name}`;
    }

    if (url.includes('cloudinary.com')) {
      return url.replace('/upload/', '/upload/c_fill,g_auto,w_600,h_800/');
    }

    return url;
  }
}
