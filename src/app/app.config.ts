import { ApplicationConfig, importProvidersFrom } from '@angular/core';
import { provideRouter } from '@angular/router';
import { routes } from './app.routes';
import { LucideAngularModule, ArrowLeft, ZoomIn, Download, AlertTriangle, Plus, Columns, Layers, SplitSquareHorizontal, ZoomOut, Maximize2, Calendar, ExternalLink, X, RotateCcw, ChevronDown, ChevronUp, ChevronLeft, ChevronRight, Search, Bookmark, LayoutGrid, Map, FileText, Settings, Bell, Users, Upload, MapPin, ArrowRight, Camera, Check, Square, Image as ImageIcon, Paperclip, Info, CloudUpload, Loader, User, TrendingUp, BarChart3, CheckCircle2, Pause, Play, Clock, Mail } from 'lucide-angular';

export const appConfig: ApplicationConfig = {
  providers: [
    provideRouter(routes),
    importProvidersFrom(LucideAngularModule.pick({
      ArrowLeft, ZoomIn, Download, AlertTriangle, Plus, Columns, Layers, SplitSquareHorizontal, ZoomOut, Maximize2, Calendar, ExternalLink, X, RotateCcw, ChevronDown, ChevronUp, ChevronLeft, ChevronRight, Search, Bookmark, LayoutGrid, Map, FileText, Settings, Bell, Users, Upload, MapPin, ArrowRight, Camera, Check, Square, Image: ImageIcon, Paperclip, Info, CloudUpload, Loader, User, TrendingUp, BarChart3, CheckCircle2, Pause, Play, Clock, Mail
    }))
  ]
};
