plugins {
  alias(libs.plugins.android.library)
  alias(libs.plugins.kotlin.compose)
  alias(libs.plugins.roborazzi)
}

android {
  namespace = "dev.stylebase"
  compileSdk = 37

  defaultConfig {
    minSdk = 24
  }

  buildFeatures {
    compose = true
  }

  testOptions {
    unitTests {
      // Robolectric needs the merged resources (the Inter fonts)
      isIncludeAndroidResources = true
      all {
        // The tests read packages/design/specs/<name>.states.json; tell them where the repo root is
        it.systemProperty("stylebase.repoRoot", rootDir.resolve("../..").canonicalPath)
        it.inputs.dir(rootDir.resolve("../../packages/design/specs")).withPropertyName("stateSpecs").withPathSensitivity(PathSensitivity.RELATIVE)
        it.maxHeapSize = "2g"
      }
    }
  }
}

roborazzi {
  outputDir.set(file("src/test/snapshots"))
}

dependencies {
  implementation(platform(libs.compose.bom))
  api(libs.compose.foundation)
  api(libs.compose.ui)

  testImplementation(platform(libs.compose.bom))
  testImplementation(libs.junit)
  testImplementation(libs.serialization.json)
  testImplementation(libs.robolectric)
  testImplementation(libs.compose.ui.test.junit4)
  testImplementation(libs.roborazzi)
  testImplementation(libs.roborazzi.compose)
  testImplementation(libs.roborazzi.junit.rule)
  testImplementation(libs.roborazzi.accessibility.check)
  debugImplementation(platform(libs.compose.bom))
  debugImplementation(libs.compose.ui.test.manifest)
}
