import { provideZonelessChangeDetection } from '@angular/core';

// Applied globally by the `@angular/build:unit-test` executor's
// `providersFile` option (see project.json's `test` target), so every spec
// runs with the same zoneless change detection the app actually bootstraps
// in main.ts. Keeps test behaviour honest for automatic-CD assumptions
// (specs must still call `fixture.detectChanges()` themselves).
export default [provideZonelessChangeDetection()];
