import { Routes } from '@angular/router';
import { Login } from './auth/login/login';
import { Register } from './auth/register/register';
import { Home } from './home/home';
import { Dashboard } from './home/dashboard/dashboard';
import { Calendar } from './home/calendar/calendar';
import { Teams } from './home/teams/teams';
import { Tasks } from './home/tasks/tasks';
import { Analytics } from './home/analytics/analytics';
import { Settings } from './home/settings/settings';
import { Profile } from './home/settings/profile/profile';
import { Preferences } from './home/settings/preferences/preferences';
import { Security } from './home/settings/security/security';
import { UserDetail } from './home/teams/user-detail/user-detail';
import { ProjectPage } from './home/teams/project/project';
import { AuthGuard } from './auth.guard';

export const routes: Routes = [
    {
        path: '',
        component: Home,
        canActivate: [AuthGuard], // parent guard
        children: [
            // Redirect default '' path to dashboard (no canActivate here)
            { path: '', redirectTo: 'dashboard', pathMatch: 'full' },

            { path: 'dashboard', title: 'project Pilot | Dashboard', component: Dashboard },
            { path: 'calendar', title: 'project Pilot | Calendar', component: Calendar },
            { path: 'projects&teams', title: 'project Pilot | Projects & Teams', component: Teams },
            { path: 'tasks', title: 'project Pilot | Tasks', component: Tasks },
            { path: 'analytics', title: 'project Pilot | Analytics', component: Analytics },
            { path: 'user-details', title: 'project Pilot | User Details', component: UserDetail },
            { path: 'project/:id', title: 'project Pilot | Project Details', component: ProjectPage },

            {
                path: 'settings',
                title: 'project Pilot | Settings',
                component: Settings,
                children: [
                    // Redirect default settings path to profile (no canActivate here)
                    { path: '', redirectTo: 'profile', pathMatch: 'full' },
                    { path: 'profile', title: 'project Pilot | Profile', component: Profile },
                    { path: 'preferences', title: 'project Pilot | Preferences', component: Preferences },
                    { path: 'security', title: 'project Pilot | Security', component: Security },
                ]
            },
        ],
    },
    { path: 'login', title: 'project Pilot | Login', component: Login },
    { path: 'register', title: 'project Pilot | Register', component: Register },
    { path: '**', redirectTo: '' },
];
