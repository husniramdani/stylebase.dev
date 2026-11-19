plugins {
  alias(libs.plugins.android.library)
  alias(libs.plugins.kotlin.compose)
  alias(libs.plugins.roborazzi)
  alias(libs.plugins.maven.publish)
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

// Published to Maven Central as dev.stylebase:stylebase. Release: set the version below, then
//   ./gradlew :stylebase:publishToMavenCentral
// with these Gradle properties (in ~/.gradle/gradle.properties, or ORG_GRADLE_PROJECT_<name> variables in CI):
//   mavenCentralUsername, mavenCentralPassword   a Central Portal user token
//   signingInMemoryKey, signingInMemoryKeyPassword   the armoured GPG private key and its password
// The upload waits in the portal for a manual Publish. ./gradlew :stylebase:publishToMavenLocal tries it locally.
mavenPublishing {
  coordinates("dev.stylebase", "stylebase", "0.1.0")
  publishToMavenCentral()
  // Unsigned only for local tries; Central refuses unsigned uploads
  if (providers.gradleProperty("signingInMemoryKey").isPresent) signAllPublications()
  pom {
    name.set("Stylebase for Compose")
    description.set("Stylebase components for Jetpack Compose, built on Compose foundation (no Material).")
    url.set("https://stylebase.dev")
    licenses {
      license {
        name.set("MIT License")
        url.set("https://opensource.org/licenses/MIT")
      }
    }
    developers {
      developer {
        id.set("husniramdani")
        name.set("Husni Ramdani")
        url.set("https://github.com/husniramdani")
      }
    }
    scm {
      url.set("https://github.com/husniramdani/stylebase.dev")
      connection.set("scm:git:https://github.com/husniramdani/stylebase.dev.git")
      developerConnection.set("scm:git:ssh://git@github.com/husniramdani/stylebase.dev.git")
    }
  }
}

dependencies {
  // api, so the published POM carries the BOM and apps resolve the foundation and ui versions it was built with
  api(platform(libs.compose.bom))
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
