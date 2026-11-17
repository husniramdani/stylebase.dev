import com.android.build.api.variant.ApplicationAndroidComponentsExtension
import javax.inject.Inject

plugins {
  alias(libs.plugins.android.application)
  alias(libs.plugins.kotlin.compose)
}

android {
  namespace = "dev.stylebase.catalog"
  compileSdk = 37

  defaultConfig {
    applicationId = "dev.stylebase.catalog"
    minSdk = 24
    targetSdk = 37
    versionCode = 1
    versionName = "0.1"
  }

  buildFeatures {
    compose = true
  }

  testOptions {
    unitTests.isIncludeAndroidResources = true
  }
}

dependencies {
  implementation(project(":stylebase"))
  implementation(platform(libs.compose.bom))
  implementation(libs.activity.compose)

  testImplementation(platform(libs.compose.bom))
  testImplementation(libs.junit)
  testImplementation(libs.robolectric)
  testImplementation(libs.compose.ui.test.junit4)
}

val copyStateSpecs = tasks.register<CopyStateSpecs>("copyStateSpecs") {
  specs.set(rootProject.layout.projectDirectory.dir("../../packages/design/specs"))
}

extensions.getByType<ApplicationAndroidComponentsExtension>().onVariants { variant ->
  variant.sources.assets?.addGeneratedSourceDirectory(copyStateSpecs, CopyStateSpecs::output)
}

/** Copies the shared state lists (specs/<name>.states.json) from packages/design/specs into the app's assets (under specs/), so they aren't duplicated in git */
abstract class CopyStateSpecs : DefaultTask() {
  @get:InputDirectory
  @get:PathSensitive(PathSensitivity.RELATIVE)
  abstract val specs: DirectoryProperty

  @get:OutputDirectory
  abstract val output: DirectoryProperty

  @get:Inject
  abstract val fs: FileSystemOperations

  @TaskAction
  fun copy() {
    fs.sync {
      from(specs) { include("*.states.json") }
      into(output.dir("specs"))
    }
  }
}
