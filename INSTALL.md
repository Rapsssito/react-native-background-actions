<p align="center">
  <img src="https://i.imgur.com/G8BUzdZ.png" />
</p>

## Install
- [Getting started](#getting-started)
- [Compatibility](#react-native-compatibility)
- [Linking](#linking)

### Getting started
Install the library using either Yarn:

```
yarn add react-native-background-actions
```

or npm:

```
npm install --save react-native-background-actions
```

### React Native Compatibility
To use this library you need to ensure you are using the correct version of React Native. If you are using a version of React Native that is lower than `0.47` you will need to upgrade before attempting to use this library latest version.

### Linking

#### Using React Native >= 0.60
Linking the package manually is not required anymore with [Autolinking](https://github.com/react-native-community/cli/blob/master/docs/autolinking.md).

- **iOS Platform:**

  `$ cd ios && pod install && cd ..` # CocoaPods on iOS needs this extra step

  **Swift Package Manager (experimental, React Native >= 0.87):** the library ships an `ios/Package.swift` (SwiftPM name `RNBackgroundActions`), so it is picked up by React Native's SwiftPM autolinking without `npx react-native spm scaffold` or `patch-package`. Run `cd ios && npx react-native spm` instead of `pod install` (see the [React Native 0.87 release notes](https://reactnative.dev/blog/2026/08/11/react-native-0.87)). Only the default local XCFrameworks setup is supported, not the remote React Native package mode.
  
  The background support requires you to activate the background capability in Xcode.
  <img width="688" alt="screenBack" src="https://user-images.githubusercontent.com/44206249/72381524-d2490e00-3717-11ea-959c-f95d94e6ae26.png">

  To support submitting the app to the App store you need to add the following to your `Info.plist`:

  ```xml
    <key>BGTaskSchedulerPermittedIdentifiers</key>
    <array>
        <string>$(PRODUCT_BUNDLE_IDENTIFIER)</string>
    </array>
  ```

- **Android Platform:**

  Modify your **`android/app/src/main/AndroidManifest.xml`** and add the following:
  ```xml
    <manifest ... >
        ...
        <uses-permission android:name="android.permission.FOREGROUND_SERVICE" />
        <uses-permission android:name="android.permission.WAKE_LOCK" />
        ...
    </manifest>
  ```

  Android 14+ requires the [`foregroundServiceType`](https://developer.android.com/about/versions/14/changes/fgs-types-required) must be set in your service tag:
  ```xml
    <manifest ... >
      ...
       <uses-permission
        android:name="android.permission.FOREGROUND_SERVICE_DATA_SYNC"
       />
        <application ... >
          ...
          <service 
            android:name="com.asterinet.react.bgactions.RNBackgroundActionsTask"
            android:foregroundServiceType="dataSync"
          />
          ...
        </application>
      ...
    </manifest>
  ```
  > **Important Notes**:
  > - Service Tag for General Background Tasks:
  >   - The example above works for general background tasks that require data synchronization.
  > - Changing `foregroundServiceType` for Specific Functions:
  >   - Depending on your use case, you may need to change the `foregroundServiceType` value. For example, for background location services, use `android:foregroundServiceType="location"` instead of `android:foregroundServiceType="dataSync"`. Add the following permissions to your AndroidManifest.xml:
  >     - `android.permission.FOREGROUND_SERVICE_LOCATION`
  >     - `android.permission.ACCESS_COARSE_LOCATION`
  >     - `android.permission.ACCESS_FINE_LOCATION`
  > - Additional Permissions:
  >   - Some foregroundServiceType values may need additional permissions. For more information, refer to the [Android Documentation](https://developer.android.com/about/versions/14/changes/fgs-types-required).
  > - Ensuring Compliance:
  >   - By setting the `foregroundServiceType` relevant to your use case, you ensure that your foreground services comply with the latest Android 14 requirements, allowing your application to function properly and meet the required security standards.

#### Using Expo (managed / prebuild workflow)

If you're using Expo Prebuild (the standard managed workflow with `app.json` / `app.config.js`), editing `AndroidManifest.xml` manually doesn't survive `expo prebuild`. This package ships with an Expo config plugin that adds the required permissions and the `android:foregroundServiceType` attribute to the service entry for you.

Add the plugin to your Expo config:

```json
{
  "expo": {
    "plugins": [
      ["react-native-background-actions", { "foregroundServiceType": "dataSync" }]
    ]
  }
}
```

The plugin accepts a single string or an array of strings. The values must match the `foregroundServiceType` array you pass to `BackgroundService.start()`:

```json
["react-native-background-actions", { "foregroundServiceType": ["dataSync", "location"] }]
```

If the plugin is added without props, it defaults to `"dataSync"`. The corresponding `FOREGROUND_SERVICE_*` permission is added automatically for each type.

#### Using React Native < 0.60

You then need to link the native parts of the library for the platforms you are using. The easiest way to link the library is using the CLI tool by running this command from the root of your project:

`$ react-native link react-native-background-actions`

If you can't or don't want to use the CLI tool, you can also manually link the library using the instructions below (click on the arrow to show them):

<details>
<summary>Manually link the library on iOS</summary>

1. In XCode, in the project navigator, right click `Libraries` ➜ `Add Files to [your project's name]`
2. Go to `node_modules` ➜ `react-native-background-actions` and add `RNBackgroundActions.xcodeproj`
3. In XCode, in the project navigator, select your project. Add `libRNBackgroundActions.a` to your project's `Build Phases` ➜ `Link Binary With Libraries`
4. Run your project (`Cmd+R`)<
</details>

<details>
<summary>Manually link the library on Android</summary>

1. Open up `android/app/src/main/java/[...]/MainApplication.java`
  - Add `import com.asterinet.react.bgactions.BackgroundActionsPackage;` to the imports at the top of the file
  - Add `new BackgroundActionsPackage()` to the list returned by the `getPackages()` method
2. Append the following lines to `android/settings.gradle`:
  	```
  	include ':react-native-background-actions'
  	project(':react-native-background-actions').projectDir = new File(rootProject.projectDir, 	'../node_modules/react-native-background-actions/android')
  	```
3. Insert the following lines inside the dependencies block in `android/app/build.gradle`:
  	```
      compile project(':react-native-background-actions')
  	```
</details>
