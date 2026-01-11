import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { HttpClientModule } from '@angular/common/http';
import { ReactiveFormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';

import { AppRoutingModule } from './app-routing.module';
import { AppComponent } from './app.component';
import { LoginComponent } from './pages/login/login.component';
import { MemeGalleryComponent } from './pages/meme-gallery/meme-gallery.component';
import { MemeDetailComponent } from './pages/meme-detail/meme-detail.component';
import { CreateMemeComponent } from './pages/create-meme/create-meme.component';
import { ProfileComponent } from './pages/profile/profile.component';
import { NavbarComponent } from './shared/components/navbar/navbar.component';
import { MemeCardComponent } from './shared/components/meme-card/meme-card.component';
import { SearchBarComponent } from './shared/components/search-bar/search-bar.component';
import { TagChipComponent } from './shared/components/tag-chip/tag-chip.component';
import { SpinnerComponent } from './shared/components/spinner/spinner.component';
import { UploadZoneComponent } from './shared/components/upload-zone/upload-zone.component';

@NgModule({
  declarations: [
    AppComponent,
    LoginComponent,
    MemeGalleryComponent,
    MemeDetailComponent,
    CreateMemeComponent,
    ProfileComponent,
    NavbarComponent,
    MemeCardComponent,
    SearchBarComponent,
    TagChipComponent,
    SpinnerComponent,
    UploadZoneComponent
  ],
  imports: [
    BrowserModule,
    CommonModule,
    AppRoutingModule,
    HttpClientModule,
    ReactiveFormsModule
  ],
  providers: [],
  bootstrap: [AppComponent]
})
export class AppModule { }