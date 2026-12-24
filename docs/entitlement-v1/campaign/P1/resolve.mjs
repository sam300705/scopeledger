// Only supply the extensionless imports used by the preview suite.
import {registerHooks} from 'node:module';
registerHooks({
  resolve(name, context, next) {
    if (['./fixtures/trusted-history', '../features/entitlements/preview',
      '../features/entitlements/example', '../../features/entitlements/example',
      '../../features/entitlements/preview'].includes(name)) {
      return next(name + '.ts', context);
    }
    return next(name, context);
  }
});
