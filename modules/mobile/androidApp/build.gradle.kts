plugins {
    alias(libs.plugins.androidApplication)
    alias(libs.plugins.composeCompiler)
    alias(libs.plugins.jetbrainsCompose)
}

android {
    namespace = "com.sangita.grantha.rasika"
    compileSdk {
        version = release(37) {
            minorApiLevel = 1
        }
    }
    defaultConfig {
        applicationId = "com.sangita.grantha.rasika"
        minSdk = 24
        targetSdk = 37
        versionCode = 1
        versionName = "0.1.0"
        testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"
        // Emulator debug uses 10.0.2.2. A phone can list several origins,
        // comma-separated: Wi-Fi LAN addresses, then http://127.0.0.1:8080 for USB reverse.
        val apiBaseUrl = (findProperty("rasika.apiBaseUrl") as String?)
            ?: "http://10.0.2.2:8080"
        val origins = apiBaseUrl.split(',').map { it.trim() }.filter { it.isNotEmpty() }
        val origin = Regex("""https?://[A-Za-z0-9._:-]+""")
        require(origins.isNotEmpty() && origins.all { it.matches(origin) }) {
            "rasika.apiBaseUrl must be comma-separated http(s) origins with no path or trailing slash"
        }
        buildConfigField("String", "API_BASE_URL", "\"${origins.joinToString(",")}\"")
    }
    buildTypes {
        getByName("debug") {
            isDebuggable = true
        }
        getByName("release") {
            isMinifyEnabled = false
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro")
        }
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    buildFeatures {
        compose = true
        buildConfig = true
    }
    packaging {
        resources {
            excludes += "/META-INF/{AL2.0,LGPL2.1}"
        }
    }
}

kotlin {
    compilerOptions {
        jvmTarget.set(org.jetbrains.kotlin.gradle.dsl.JvmTarget.JVM_17)
    }
}

// ---------------------------------------------------------------------------
// Compose Multiplatform resource packaging workaround (TRACK-138).
//
// :modules:shared:presentation uses the AGP KMP library target
// (com.android.kotlin.multiplatform.library). The Compose Gradle plugin does not
// wire its Compose-resources -> Android-assets bridge for that target: the
// generated copyAndroidMainComposeResourcesToAndroidAssets task has no configured
// output directory, so runtime resources (Fraunces / Work Sans fonts, trinity.png)
// never reach the APK and Res.font.* / Res.drawable.* silently fall back.
//
// We copy the module's prepared commonMain composeResources into this app's assets
// under the package-qualified path the resource reader expects
// (composeResources/com.sangita.grantha.shared.presentation/...). iOS and JVM are
// unaffected — they assemble resources correctly. Remove once the Compose plugin
// supports the KMP android library target.
// Ref: application_documentation/05-frontend/mobile/track-138-visual-design.md
// ---------------------------------------------------------------------------
val presentationResPackage = "com.sangita.grantha.shared.presentation"
val syncPresentationComposeResources = tasks.register<Sync>("syncPresentationComposeResources") {
    val presentation = project(":modules:shared:presentation")
    dependsOn("${presentation.path}:prepareComposeResourcesTaskForCommonMain")
    from(
        presentation.layout.buildDirectory.dir(
            "generated/compose/resourceGenerator/preparedResources/commonMain/composeResources",
        ),
    )
    into(
        layout.buildDirectory.dir(
            "generated/composeResourcesAssets/composeResources/$presentationResPackage",
        ),
    )
}

android {
    sourceSets.named("main") {
        // Prefer files(...).builtBy so AGP/Lint consumers (merge*Assets, lintVital*) declare
        // an explicit dependency on the Sync — a bare absolute path only worked for merge*Assets.
        assets.srcDir(
            files(layout.buildDirectory.dir("generated/composeResourcesAssets"))
                .builtBy(syncPresentationComposeResources),
        )
    }
}

tasks.matching { task ->
    val n = task.name
    (n.startsWith("merge") && n.endsWith("Assets")) ||
        n.contains("LintVitalReportModel") ||
        n.startsWith("lintVital")
}.configureEach { dependsOn(syncPresentationComposeResources) }

dependencies {
    implementation(project(":modules:shared:presentation"))
    implementation(project(":modules:shared:mobile-data"))
    implementation(libs.androidx.activity.compose)
    implementation(libs.androidx.core.ktx)
    implementation(libs.compose.ui)
    implementation(libs.compose.material3)
    androidTestImplementation(libs.androidx.test.core)
    androidTestImplementation(libs.androidx.test.runner)
    androidTestImplementation(libs.androidx.test.ext.junit)
    androidTestImplementation(libs.compose.ui.test.junit4)
}
